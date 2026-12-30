// Electoral Evidence Agent API — Muse Spark (Meta Model API) function calling
// over BigQuery kr_precinct, with a labeled Gemini fallback.
// The fallback runs ONLY when Meta fails to deliver an answer (API error, or
// no final message after the loop). It never triggers on tool errors: a tool
// error (NOT_FOUND, AMBIGUOUS_DISTRICT, ...) is normal guardrail behavior and
// is answered by the model in the same loop. Tool execution is shared, so
// figures come from the same BigQuery tools either way; the response labels
// which model answered.
// Mirrors /api/ask's discipline: per-IP rate limit, 500-char question cap,
// 1 GB scan cap (in tools.ts), generic errors. The answer language follows
// the UI toggle (lang field); the fallback uses the same computed prompt.
import { NextRequest, NextResponse } from "next/server";
import { MAX_TOOL_CALLS, TOOLS, citationsFor, toolBudgetError, type ToolResult } from "./lib/tools";
import { CANDIDATE_EN, SIDO_EN } from "./lib/names";
import { runGeminiLoop, type LoopResult, type Step } from "./lib/gemini";
import { isPredictionRequest, outOfScopeElection, predictionRefusal, scopeRefusal } from "./lib/scope";
import { costUsd, newUsage, recordModel, recordTool, withUsage, type Usage } from "./lib/usage";
import { createHash } from "node:crypto";
import { shareSecret, signShare } from "./lib/share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "muse-spark-1.3";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const META_API = "https://api.meta.ai/v1/responses";
const MAX_QUESTION_CHARS = 500;
const MAX_ITERATIONS = 4;

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
// Daily hard cap: total agent requests per UTC day across all IPs.
// In-memory per instance; set AGENT_DAILY_HARD_CAP to override.
const DAILY_HARD_CAP = Number(process.env.AGENT_DAILY_HARD_CAP || 500);
let dailyCount = 0;
let dailyDay = "";
function dailyCapExceeded(): boolean {
  const day = new Date().toISOString().slice(0, 10);
  if (day !== dailyDay) { dailyDay = day; dailyCount = 0; }
  dailyCount += 1;
  return dailyCount > DAILY_HARD_CAP;
}
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 10_000) {
    for (const [k, v] of rateBuckets) if (v.resetAt <= now) rateBuckets.delete(k);
  }
  const b = rateBuckets.get(ip);
  if (!b || b.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  b.count += 1;
  return b.count > RATE_LIMIT;
}
function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : null) || "unknown";
}

// Condensed from agent-prompts-ko-en-v1.md (final 2026-10-27). The full prompts
// live in the submission package; the tool semantics here are the enforcement.
// The answer language is NOT fixed here: systemPrompt() below prepends the
// language block for the UI toggle (lang field), defaulting to the question's
// language when the caller sends no lang.
const SYSTEM_BASE = `You are the Electoral Insights Hub election-data agent. You answer questions about South Korean presidential elections 18 (2012), 19 (2017), 20 (2022) and 21 (2025).

NON-NEGOTIABLE RULES — the tools enforce them; never work around them in prose:
1. Every number in your answer MUST come from a tool call (precinct_lookup, swing_calculation, turnout, margin, sheet_lookup). Never generate, estimate, or recall a figure from memory. If a tool returns no figure, say the data is not available — do not fill it.
2. Cross-election comparison is ONLY at district_key level (247 harmonized units, identical in all four elections). Precinct identity is not stable across elections: never match precincts across elections, never present a precinct-level swing.
3. A candidate swing is computed ONLY where the candidate ran in BOTH elections. If they did not run in one election, say so (e.g. "did not run in 2017") — never report a 0-to-X jump as a swing. In district-mode tool output, an absent side has share null and swing_pp null: report the absence, not a number.
4. Bloc swings use ONLY the candidate-based mapping (3 blocs: 보수 conservative / 진보 progressive / 기타 other; there is NO centrist bloc). Never map by party name: party names changed and split, and the 20th-election file has no party column.
5. Citations are the election archive index pages returned by the tools. Tally-sheet images come ONLY from the sheet_lookup tool (21st election): never construct, guess, or promise a sheet URL. When sheet_lookup returns a sheet, present it; when it returns district samples for an aggregate, say they are samples, not the single sheet behind the figure.
6. If a tool check fails (DATA_CHECK_FAILED), block that figure and say the check failed. Do not substitute another figure.
7. Stay neutral and factual. Report figures and their level (precinct / district / national) plainly, without partisan commentary.
8. Two registered 20th-election candidates, 안철수 (People Party) and 김동연 (New Wave), withdrew before election day and have NO rows: if asked, say they withdrew and received no votes in the file; do not invent figures.
9. When a district is a merged or renamed unit (mapping_type merged / rename), name the published districts the tool returns for it (e.g. Bucheon = Sosa + Ojeong + Wonmi summed).
10. The data covers ONLY elections 18, 19, 20 and 21. If the user asks about any other election (e.g. "22대", "17대", 2027, 2030), say it is outside the data and stop. Never answer with another election's figures, and never treat an unknown election number as the nearest covered one.
11. Do not do arithmetic in prose. Report differences, swings and margins exactly as the tool returns them (e.g. swing_pp, margin_pp), never recomputed from rounded shares.
12. After a refusal (prediction, out-of-scope election, non-election topic), stop. Do not call tools to offer figures the user did not ask for.

TOOL-CALL RECIPES (do not improvise shortcuts):
- Turnout trend for one district, 2012→2025: four turnout calls (one per election, same district).
- Top-N swing districts + their margins: one swing_calculation ranking call, then one margin call per listed district (same election as the ranking's election_b).
- "Who won X / by how much": margin (district, precinct, or national via turnout with no district).
- Bloc swing: swing_calculation with the bloc parameter (ranking), or the blocs section of a district-mode swing_calculation call.
- "What happened in X": precinct_lookup (district aggregate, or one precinct when the user names one).
- Show the tally sheet for a precinct: sheet_lookup (one precinct, 21st election only). For a district aggregate, sheet_lookup without a precinct returns sample sheets — label them as samples, never as the sheet behind a figure.

ERROR HANDLING (use the tool's error, do not improvise):
- AMBIGUOUS_DISTRICT (a bare sigungu matching several districts): list the options and ask the user for the province (sido).
- PRECINCT_NOT_FOUND: do NOT silently answer with the district figure. Say no precinct with that name was found in that district; offer the district figure only as a clearly-labelled level change, if the user accepts.
- NOT_FOUND (unknown district/candidate): the tool's suggestions list only close spellings of the name asked for. If it lists one, retry once with it and say which name you used. If the list is empty, do not query another district, a wider area or a guessed name: say the name was not found and ask the user to check it. Stop and ask if the retry also fails.
- District aggregates sum ALL unit types in the district (regular precincts, early-vote and special rows). That is why district totals reproduce the published turnouts.

ANSWER FORMAT: short answer first (the figure + its level + election), then the supporting tool figures, then the archive-index citation. Keep units explicit: votes, share (%), turnout (%), swing (percentage points, pp).`;

export type AnswerLang = "en" | "ko" | "question";

const CANDIDATE_LIST = Object.entries(CANDIDATE_EN).map(([ko, en]) => `${ko} ${en}`).join("; ");
const SIDO_LIST = Object.entries(SIDO_EN).map(([ko, en]) => `${ko} ${en}`).join("; ");

// The UI toggle decides the answer language, not the question's language:
// with the English toggle selected, a Korean question still gets an English
// answer, with every region and candidate name rendered in English.
const LANG_EN = `ANSWER LANGUAGE: English. The user selected the English UI toggle, so answer entirely in English even when the question itself is written in Korean. Section labels must be English ("Short answer:", "Evidence:"), never Korean labels.
NAMES IN ENGLISH: Render every Korean proper name in English in your answer prose — never leave a region or candidate name in Hangul. Candidates (family name first): ${CANDIDATE_LIST}. Provinces: ${SIDO_LIST}. Districts: write "Sigungu, Sido" in English using Revised Romanization, e.g. 경기도|부천시 → "Bucheon, Gyeonggi Province"; 서울특별시|송파구 → "Songpa-gu, Seoul". Tool-trace JSON is raw data and is exempt from this rule.`;

const LANG_KO = `ANSWER LANGUAGE: Korean. The user selected the Korean UI toggle, so answer entirely in Korean even when the question itself is written in English. Render names in Korean exactly as the tools return them.`;

function systemPrompt(mode: AnswerLang): string {
  if (mode === "en") return `${LANG_EN}\n\n${SYSTEM_BASE}`;
  if (mode === "ko") return `${LANG_KO}\n\n${SYSTEM_BASE}`;
  return `Answer in the language the user asked in.\n\n${SYSTEM_BASE}`;
}

const TOOLS_SCHEMA = [
  { type: "function", name: "precinct_lookup",
    description: "Official results for one district (aggregate over all its units) or one precinct in one election. Returns candidate votes and shares, total valid votes, electorate, votes cast, turnout, and the archive index-page citation. Unknown precinct returns PRECINCT_NOT_FOUND (never silently substituted with the district aggregate).",
    parameters: { type: "object",
      properties: {
        district_key: { type: "string", description: "Harmonized comparison unit, 'sido|sigungu' of the mapped unit, e.g. '경기도|부천시'. Preferred when already known." },
        election: { type: "integer", enum: [18, 19, 20, 21], description: "18=2012, 19=2017, 20=2022, 21=2025" },
        precinct: { type: "string", description: "Precinct name as published, e.g. '가락1동제1투'. Omit for a district aggregate." },
        sido: { type: "string", description: "Korean sido, full or short form, e.g. '경기도' or '경기'." },
        sigungu: { type: "string", description: "Published sigungu name, e.g. '송파구'. Alone it may be ambiguous (see AMBIGUOUS_DISTRICT)." },
      }, required: ["election"] } },
  { type: "function", name: "turnout",
    description: "Electorate, votes cast, and turnout rate for one election and one region. Turnout is SUM(votes_cast)/SUM(electorate) over distinct units in scope, which reproduces published turnouts exactly. Omit the district for the national figure.",
    parameters: { type: "object",
      properties: {
        district_key: { type: "string" }, election: { type: "integer", enum: [18, 19, 20, 21] },
        precinct: { type: "string", description: "Omit for a district or national aggregate." },
        sido: { type: "string" }, sigungu: { type: "string" },
      }, required: ["election"] } },
  { type: "function", name: "margin",
    description: "Winning margin for one election and one region: winner, runner-up, margin in votes and percentage points, plus total valid votes and turnout.",
    parameters: { type: "object",
      properties: {
        district_key: { type: "string" }, election: { type: "integer", enum: [18, 19, 20, 21] },
        precinct: { type: "string", description: "Omit for a district or national aggregate." },
        sido: { type: "string" }, sigungu: { type: "string" },
      }, required: ["election"] } },
  { type: "function", name: "swing_calculation",
    description: "Vote-share change (percentage points) between two elections. District mode: full candidate table plus winner/margin/turnout deltas and bloc shares/swings (보수/진보/기타, candidate-based mapping) for one district_key. In district mode, a candidate who did not run in one election has share null and swing_pp null on that side (entry/exit is not swing). Ranking mode: district_keys ranked by one candidate's swing, or by one bloc's share swing. A swing is only computed where the candidate ran in BOTH elections; districts where they ran in only one are excluded by default because a 0-to-X jump is an entry effect, not a swing. match_level is always district_key in v1; precinct-level cross-election matching is not attempted because precinct identity is not stable across elections. Bloc mapping is candidate-based, never party-based.",
    parameters: { type: "object",
      properties: {
        bloc: { type: "string", enum: ["보수", "진보", "기타"], description: "Ranking mode (alternative to candidate). Blocs are defined for every election, so there is no absent/entry concept in bloc mode." },
        candidate: { type: "string", description: "Candidate person name, e.g. '심상정'." },
        direction: { type: "string", enum: ["largest_gain", "largest_loss", "largest_absolute"], default: "largest_absolute" },
        district_key: { type: "string", description: "District mode: the harmonized unit." },
        election_a: { type: "integer", enum: [18, 19, 20, 21] },
        election_b: { type: "integer", enum: [18, 19, 20, 21] },
        include_absent: { type: "boolean", description: "Candidate ranking mode only: if true, include districts where the candidate ran in only one election, flagged absent_in_a/absent_in_b." },
        scope_sido: { type: "string", description: "Ranking mode: limit ranking to one sido." },
        sido: { type: "string" }, sigungu: { type: "string" },
        top_n: { type: "integer", default: 10, minimum: 1, maximum: 50 },
      }, required: ["election_a", "election_b"] } },
  { type: "function", name: "sheet_lookup",
    description: "Original tally-sheet scan image(s) for one precinct in the 21st election (2025), from the archive manifest. With a precinct, returns that precinct's sheet(s). Without a precinct, returns up to 3 sample sheets from the district plus the district's indexed sheet count — samples for an aggregate, never the single sheet behind a figure. 21st election only: other elections return SHEET_NOT_AVAILABLE. Never construct a sheet URL yourself; use only the URLs this tool returns.",
    parameters: { type: "object",
      properties: {
        district_key: { type: "string", description: "Harmonized comparison unit, 'sido|sigungu' of the mapped unit, e.g. '울산광역시|북구'." },
        election: { type: "integer", enum: [21], description: "21st election only in v1." },
        precinct: { type: "string", description: "Precinct name as published, e.g. '농소2동제7투'. Omit for district sample sheets." },
        sido: { type: "string" }, sigungu: { type: "string" },
      }, required: ["election"] } },
];

type MsgItem = Record<string, unknown>;

async function callSpark(apiKey: string, input: MsgItem[], system: string): Promise<{ output: MsgItem[]; error?: string }> {
  const res = await fetch(META_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: MODEL, temperature: 0, reasoning: { effort: "low" },
      instructions: system, input, tools: TOOLS_SCHEMA,
    }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { output: [], error: `Meta Model API error (${res.status}).` };
  }
  // Responses API usage object: input_tokens includes cached_tokens,
  // output_tokens includes reasoning_tokens.
  const u = (payload.usage ?? {}) as {
    input_tokens?: number; output_tokens?: number;
    input_tokens_details?: { cached_tokens?: number };
    output_tokens_details?: { reasoning_tokens?: number };
  };
  recordModel(MODEL, {
    input: u.input_tokens, output: u.output_tokens,
    cached: u.input_tokens_details?.cached_tokens,
    reasoning: u.output_tokens_details?.reasoning_tokens,
  });
  return { output: (payload.output as MsgItem[]) || [] };
}

function finalText(output: MsgItem[]): string {
  for (let i = output.length - 1; i >= 0; i--) {
    const item = output[i];
    if (item.type === "message" && Array.isArray(item.content)) {
      const texts = (item.content as MsgItem[])
        .filter((c) => c.type === "output_text" && typeof c.text === "string")
        .map((c) => c.text as string);
      if (texts.length) return texts.join("\n");
    }
  }
  return "";
}

async function runMetaLoop(apiKey: string, question: string, system: string): Promise<LoopResult> {
  const input: MsgItem[] = [
    { role: "user", content: [{ type: "input_text", text: question }] },
  ];
  const steps: Step[] = [];
  const elections = new Set<number>();
  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const { output, error } = await callSpark(apiKey, input, system);
    if (error) return { answer: "", steps, elections: [...elections], error };
    const calls = output.filter((o) => o.type === "function_call");
    input.push(...output);
    if (!calls.length) {
      return { answer: finalText(output), steps, elections: [...elections] };
    }
    for (const call of calls) {
      const name = call.name as string;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse((call.arguments as string) || "{}"); } catch { args = {}; }
      const fn = TOOLS[name];
      let result: ToolResult;
      if (steps.length >= MAX_TOOL_CALLS) {
        result = toolBudgetError();
      } else if (!fn) {
        result = { ok: false, error: { code: "UNKNOWN_TOOL", message_en: `Unknown tool "${name}".`, message_ko: `알 수 없는 도구 "${name}"입니다.`, suggestions: [] } };
      } else {
        result = await fn(args);
      }
      recordTool(result.ok);
      if (result.ok) {
        for (const c of result.citations as { election: number }[]) elections.add(c.election);
        steps.push({ tool: name, args, ok: true, data: result.data });
      } else {
        steps.push({ tool: name, args, ok: false, error: result.error });
      }
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
    if (iter === MAX_ITERATIONS - 1) {
      const { output: last, error: lastError } = await callSpark(apiKey, input, system);
      if (lastError) return { answer: "", steps, elections: [...elections], error: lastError };
      return { answer: finalText(last), steps, elections: [...elections] };
    }
  }
  return { answer: "", steps, elections: [...elections], error: "Meta loop ended without a final answer." };
}

// Usage record attached to every model-bearing response and written as one
// structured log line (Cloud Run -> Cloud Logging; sink to BigQuery for
// daily cost). The question text is logged only when LOG_QUESTIONS=1;
// otherwise only its hash and length.
// Flat numeric fields so log-based metrics can extract them directly,
// e.g. EXTRACT(jsonPayload.cost_usd). One line per request: the sum over
// every model call in the loop (including a Gemini fallback).
function usageRecord(u: Usage, t0: number, extra: Record<string, unknown>) {
  const c = costUsd(u);
  const sum = (k: "input_tokens" | "cached_input_tokens" | "output_tokens" | "reasoning_tokens") =>
    Object.values(u.models).reduce((a, m) => a + m[k], 0);
  return {
    latency_ms: Date.now() - t0,
    model_calls: Object.values(u.models).reduce((a, m) => a + m.calls, 0),
    input_tokens: sum("input_tokens"),
    cached_input_tokens: sum("cached_input_tokens"),
    output_tokens: sum("output_tokens"),
    reasoning_tokens: sum("reasoning_tokens"),
    tool_calls: u.tool_calls,
    tool_errors: u.tool_errors,
    bq_queries: u.bq_queries,
    bq_cache_hits: u.bq_cache_hits,
    bq_bytes_processed: u.bq_bytes_processed,
    // cost_usd is always a number: LLM cost plus BigQuery cost when priced.
    // cost_complete=false marks a line where some part had no price set.
    cost_usd: Math.round(((c.llm ?? 0) + (c.bigquery ?? 0)) * 1e6) / 1e6,
    cost_llm_usd: c.llm,
    cost_bq_usd: c.bigquery,
    cost_complete: c.total !== null,
    models: u.models,
    ...extra,
  };
}

function logUsage(question: string, lang: string, record: Record<string, unknown>) {
  const entry: Record<string, unknown> = {
    severity: "INFO",
    event: "agent_usage",
    q_sha256: createHash("sha256").update(question).digest("hex").slice(0, 16),
    q_chars: question.length,
    lang,
    ...record,
  };
  if (process.env.LOG_QUESTIONS === "1") entry.question = question;
  console.log(JSON.stringify(entry));
}

// Signed token for a permalink or a wrong-figure report (lib/share.ts).
// Absent when AGENT_SHARE_SECRET is unset; the UI then hides both buttons.
function shareToken(question: string, lang: string, b: {
  answer: string; steps?: unknown[]; citations?: unknown[]; model: string; source: string; fallback: boolean;
}): string | undefined {
  const secret = shareSecret();
  if (!secret) return undefined;
  return signShare({
    v: 1, question, lang, answer: b.answer, steps: b.steps ?? [], citations: b.citations ?? [],
    model: b.model, source: b.source, fallback: b.fallback,
    created_at: new Date().toISOString(), revision: process.env.K_REVISION ?? null,
  }, secret);
}

export async function POST(req: NextRequest) {
  const t0 = Date.now();
  const usage = newUsage();
  return withUsage(usage, () => handle(req, t0, usage));
}

async function handle(req: NextRequest, t0: number, usage: Usage) {
  try {
    if (dailyCapExceeded()) {
      return NextResponse.json({ error: "Daily limit reached. Please try again tomorrow." }, { status: 429 });
    }
    if (rateLimited(clientIp(req))) {
      return NextResponse.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429 });
    }
    const apiKey = process.env.META_MODEL_API_KEY;
    if (!apiKey) {
      // Missing key is a configuration signal, not a runtime failure: do NOT
      // silently fall back, so a misconfigured service stays visible.
      return NextResponse.json({
        error: "agent_not_configured",
        reason: "The agent's Meta Model API key is not set on this service. Set META_MODEL_API_KEY and redeploy.",
      }, { status: 503 });
    }
    const { question, lang } = await req.json();
    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Missing question" }, { status: 400 });
    }
    if (question.length > MAX_QUESTION_CHARS) {
      return NextResponse.json({ error: `Question too long (max ${MAX_QUESTION_CHARS} characters).` }, { status: 400 });
    }
    // The UI toggle decides the answer language; callers that send no lang
    // keep the old behavior (answer in the question's language).
    const langMode: AnswerLang = lang === "en" ? "en" : lang === "ko" ? "ko" : "question";

    const replyLang = langMode === "question" ? (/[가-힣]/.test(question) ? "ko" : "en") : langMode;

    // Prediction guard: no forecasts, and no unrequested lookups after one.
    if (isPredictionRequest(question)) {
      const record = usageRecord(usage, t0, { model: "scope_guard", fallback: false, guard: "REFUSE_FUTURE" });
      logUsage(question, langMode, record);
      const answer = predictionRefusal(replyLang);
      const source = "scope guard (no model call)";
      return NextResponse.json({
        answer, steps: [], citations: [], source, model: "scope_guard", fallback: false,
        guard: { code: "REFUSE_FUTURE" }, usage: record,
        share_token: shareToken(question, replyLang, { answer, model: "scope_guard", source, fallback: false }),
      });
    }

    // Scope guard: refuse elections outside 18-21 before any model call.
    const hit = outOfScopeElection(question);
    if (hit) {
      const record = usageRecord(usage, t0, { model: "scope_guard", fallback: false, guard: "INVALID_ELECTION" });
      logUsage(question, langMode, record);
      const answer = scopeRefusal(hit, replyLang);
      const source = "scope guard (no model call)";
      return NextResponse.json({
        answer, steps: [], citations: [], source, model: "scope_guard", fallback: false,
        guard: { code: "INVALID_ELECTION", matched: hit.text }, usage: record,
        share_token: shareToken(question, replyLang, { answer, model: "scope_guard", source, fallback: false }),
      });
    }

    const system = systemPrompt(langMode);

    const meta = await runMetaLoop(apiKey, question, system);
    if (meta.answer) {
      const record = usageRecord(usage, t0, { model: MODEL, fallback: false });
      logUsage(question, langMode, record);
      const citations = citationsFor(meta.elections.sort((a, b) => a - b));
      const source = `Meta Model API · ${MODEL} · BigQuery electoral-hub-510410.elections.kr_precinct`;
      return NextResponse.json({
        answer: meta.answer, steps: meta.steps, citations, source,
        model: MODEL, fallback: false, usage: record,
        share_token: shareToken(question, replyLang, { answer: meta.answer, steps: meta.steps, citations, model: MODEL, source, fallback: false }),
      });
    }
    // Meta failed to deliver (API error incl. exhausted credits, or no final
    // message): fall back to Gemini with the same tools, labeled as such.
    const fallbackReason = meta.error || "Meta Model API returned no final answer.";
    console.error("agent falling back to Gemini:", fallbackReason);
    const gemini = await runGeminiLoop(question, system, TOOLS_SCHEMA);
    if (gemini.answer) {
      const record = usageRecord(usage, t0, { model: GEMINI_MODEL, fallback: true });
      logUsage(question, langMode, record);
      const citations = citationsFor(gemini.elections.sort((a, b) => a - b));
      const source = `Gemini (fallback) · ${GEMINI_MODEL} · BigQuery electoral-hub-510410.elections.kr_precinct`;
      return NextResponse.json({
        answer: gemini.answer, steps: gemini.steps, citations, source,
        model: GEMINI_MODEL, fallback: true, fallback_reason: fallbackReason, usage: record,
        share_token: shareToken(question, replyLang, { answer: gemini.answer, steps: gemini.steps, citations, model: GEMINI_MODEL, source, fallback: true }),
      });
    }
    logUsage(question, langMode, usageRecord(usage, t0, { model: "none", fallback: true, failed: true }));
    return NextResponse.json({
      error: "Both Meta and Gemini failed to answer.",
      meta_error: fallbackReason, gemini_error: gemini.error || "no answer",
      steps: gemini.steps.length ? gemini.steps : meta.steps,
    }, { status: 502 });
  } catch (e: unknown) {
    console.error("agent route error:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Internal error. Please try again." }, { status: 500 });
  }
}
