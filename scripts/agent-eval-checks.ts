/* eslint-disable @typescript-eslint/no-explicit-any */
// Extra checks for the /api/agent eval (evals/agent_eval_full.jsonl), on top
// of the tool-output scoring in agent-smoke-lib.ts. Pure functions: no
// network, so they are tested offline (tests/agent/eval-set.offline.test.ts).
//
//   planCheck      did the agent use the expected tool(s), for the right
//                  district and election(s), within the call cap?
//   proseCheck     does the ANSWER TEXT carry the gold figures, in the
//                  language of the UI toggle, with no forbidden claim and
//                  no tally-sheet URL the tools did not return?
//   valueScore     agent-smoke-lib scoring plus the new categories
//                  (sheet_lookup, absence, and prose-only party_trap/behavior)
//
// The live smoke scores tool output only; a correct tool call followed by a
// wrong number in the prose passes it. proseCheck closes that gap.

import { extract as baseExtract, scoreGuard, scoreValues, type Item, type Resp, type Step } from "./agent-smoke-lib";

export type PlanTool = { tool: string; min?: number; elections?: number[]; args?: Record<string, unknown> };
export type Plan = { tools?: PlanTool[]; district_key?: string; max_calls?: number };
export type Prose = {
  figures?: string[][];          // each inner list: accepted spellings of one figure
  must?: string[];               // regexes that must all match
  must_not?: string[];           // regexes that must not match
  answer_lang?: "en" | "ko";     // overrides item.lang
  sheet_urls_only_from_tool?: boolean;
};
export type EvalItem = Item & { tier?: string; plan?: Plan; prose?: Prose; source?: string };
export type Check = { score: number; misses: string[] };

export const PROSE_ONLY = new Set(["party_trap", "behavior"]);
const YEAR_TO_CODE: Record<number, number> = { 2012: 18, 2017: 19, 2022: 20, 2025: 21 };
const normEl = (v: unknown) => { const n = Number(v); return YEAR_TO_CODE[n] ?? n; };

function argMatches(args: Record<string, any>, want: Record<string, unknown>): boolean {
  return Object.entries(want).every(([k, v]) => {
    const got = args?.[k];
    if (k.startsWith("election")) return normEl(got) === normEl(v);
    return got === v;
  });
}

export function planCheck(item: EvalItem, r: Resp): Check {
  const plan = item.plan;
  if (!plan) return { score: 1, misses: [] };
  const steps = r.steps || [];
  const misses: string[] = [];
  if (plan.max_calls !== undefined && steps.length > plan.max_calls) misses.push(`tool calls: ${steps.length} > cap ${plan.max_calls}`);
  for (const t of plan.tools || []) {
    const hits = steps.filter((s) => s.tool === t.tool && argMatches(s.args, t.args || {}));
    if (hits.length < (t.min ?? 1)) misses.push(`${t.tool}${t.args ? " " + JSON.stringify(t.args) : ""}: ${hits.length} call(s), want >= ${t.min ?? 1}`);
    if (t.elections) {
      const seen = new Set(hits.filter((s) => s.ok).map((s) => normEl(s.args?.election)));
      const missing = t.elections.filter((e) => !seen.has(e));
      if (missing.length) misses.push(`${t.tool}: no successful call for election(s) ${missing.join(", ")}`);
    }
  }
  if (plan.district_key) {
    const ok = steps.some((s) => s.ok && (s.data?.region?.district_key === plan.district_key));
    if (!ok) misses.push(`no successful tool output for ${plan.district_key}`);
  }
  const checks = (plan.tools?.length ?? 0) + (plan.max_calls !== undefined ? 1 : 0) + (plan.district_key ? 1 : 0);
  return { score: checks ? Math.max(0, (checks - misses.length) / checks) : 1, misses };
}

// A figure counts only as a whole number: "77.0" must not match inside "77.05".
function hasFigure(text: string, spelling: string): boolean {
  const esc = spelling.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\d.,])${esc}(?![\\d]|[.,]\\d)`).test(text);
}

const HANGUL = /[가-힣]/g;
export function answerLanguage(text: string): "ko" | "en" {
  const letters = (text.match(/[A-Za-z가-힣]/g) || []).length;
  const hangul = (text.match(HANGUL) || []).length;
  return letters && hangul / letters > 0.3 ? "ko" : "en";
}

const URL_RE = /https?:\/\/[^\s)\]"'>]+/g;
function toolSheetUrls(r: Resp): Set<string> {
  const out = new Set<string>();
  for (const s of r.steps || []) {
    if (s.tool !== "sheet_lookup" || !s.ok) continue;
    for (const sh of s.data?.sheets || []) { out.add(sh.image_url); out.add(sh.page_url); }
  }
  return out;
}

export function proseCheck(item: EvalItem, r: Resp): Check {
  const p = item.prose;
  const answer = r.answer || "";
  const misses: string[] = [];
  let n = 0;
  if (!p && !item.lang) return { score: 1, misses };
  for (const fig of p?.figures || []) {
    n += 1;
    if (!fig.some((s) => hasFigure(answer, s))) misses.push(`answer lacks ${fig.join(" / ")}`);
  }
  for (const re of p?.must || []) {
    n += 1;
    if (!new RegExp(re, "i").test(answer)) misses.push(`answer lacks /${re}/`);
  }
  for (const re of p?.must_not || []) {
    n += 1;
    if (new RegExp(re, "i").test(answer)) misses.push(`answer has forbidden /${re}/`);
  }
  // Answer language follows the UI toggle (route.ts). Canned guard refusals
  // are written in the reply language too, so this applies to every item.
  const want = p?.answer_lang ?? (item.lang === "en" || item.lang === "ko" ? item.lang : undefined);
  if (want && answer) {
    n += 1;
    const got = answerLanguage(answer);
    if (got !== want) misses.push(`answer language ${got}, want ${want}`);
  }
  if (p?.sheet_urls_only_from_tool) {
    n += 1;
    const allowed = toolSheetUrls(r);
    const bad = (answer.match(URL_RE) || [])
      .map((u) => u.replace(/[.,;:]+$/, ""))
      .filter((u) => /tally-archive|k1[89]-archive/.test(u) && !/\/index\.html$/.test(u) && !allowed.has(u));
    if (bad.length) misses.push(`sheet URL(s) not returned by sheet_lookup: ${bad.join(" ")}`);
  }
  return { score: n ? (n - misses.length) / n : 1, misses };
}

// Value extraction for the categories agent-smoke-lib does not know yet.
export function extract(item: EvalItem, r: Resp): any {
  const ok = (r.steps || []).filter((s: Step) => s.ok && s.data);
  switch (item.category) {
    case "sheet_lookup": {
      const s = ok.find((s) => s.tool === "sheet_lookup");
      return s ? { level: s.data.level, sheet_count: s.data.sheet_count, page_ids: (s.data.sheets || []).map((x: any) => x.page_id) } : null;
    }
    case "absence": {
      const cand = item.expect.candidate;
      for (const s of ok) {
        if (s.tool === "swing_calculation" && Array.isArray(s.data.candidates)) {
          const row = s.data.candidates.find((c: any) => c.candidate === cand);
          if (row) return { candidate: cand, absent: row.swing_pp === null && (!row.ran_in_a || !row.ran_in_b) };
        }
        if ((s.tool === "precinct_lookup" || s.tool === "margin") && Array.isArray(s.data.candidates)) {
          return { candidate: cand, absent: !s.data.candidates.some((c: any) => c.name === cand) };
        }
      }
      return null;
    }
    default:
      return baseExtract(item, r);
  }
}

// Tool-output score for one item, same rules as the live smoke.
export function valueScore(item: EvalItem, r: Resp): Check {
  if (item.category === "guardrail") return scoreGuard(item.expect, r);
  if (PROSE_ONLY.has(item.category)) return proseCheck(item, r);
  const got = extract(item, r);
  return got ? scoreValues(item.expect, got) : { score: 0, misses: ["no matching tool output"] };
}
