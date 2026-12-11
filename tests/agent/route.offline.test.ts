// Offline tests for POST /api/agent (app/api/agent/route.ts).
// The Meta Model API is a scripted fetch, Gemini is a scripted fake and
// BigQuery answers from the fixture, so nothing here spends money.
// Run: npm run test:agent:offline
import "./support/setup";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { metaRequests, scriptMeta, fnCall, message } from "./support/fake-meta";
import { setGeminiHandler, geminiCalls } from "./support/fake-genai";
import { bigQueryCalls } from "./support/fake-bigquery";
import { POST } from "../../app/api/agent/route";
import { MAX_TOOL_CALLS } from "../../app/api/agent/lib/tools";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const JONGNO = "서울특별시|종로구";
let ipSeq = 0;

process.env.META_MODEL_API_KEY = "offline-test-key";
process.env.BQ_PRICE_PER_TIB = "6.25";

async function ask(body: Record<string, unknown>, ip = `10.0.0.${++ipSeq % 250}`): Promise<{ status: number; json: Any; logs: Any[] }> {
  const logs: Any[] = [];
  const orig = console.log;
  console.log = (line: unknown) => { try { logs.push(JSON.parse(String(line))); } catch { logs.push(line); } };
  const origErr = console.error;
  console.error = () => {};
  try {
    const req = new Request("http://localhost/api/agent", {
      method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    });
    const res = await POST(req as Any);
    return { status: res.status, json: await res.json(), logs };
  } finally {
    console.log = orig;
    console.error = origErr;
  }
}

beforeEach(() => {
  scriptMeta([]);
  setGeminiHandler(null);
  geminiCalls.length = 0;
});

test("missing Meta key: 503, no silent fallback, no model call", async () => {
  const key = process.env.META_MODEL_API_KEY;
  delete process.env.META_MODEL_API_KEY;
  try {
    const r = await ask({ question: "2025년 종로구 투표율은?" });
    assert.equal(r.status, 503);
    assert.equal(r.json.error, "agent_not_configured");
    assert.equal(metaRequests.length + geminiCalls.length, 0);
  } finally { process.env.META_MODEL_API_KEY = key; }
});

test("empty and over-long questions are rejected before any model call", async () => {
  assert.equal((await ask({ question: "" })).status, 400);
  assert.equal((await ask({ question: "가".repeat(501) })).status, 400);
  assert.equal(metaRequests.length, 0);
});

test("prediction guard: refused with REFUSE_FUTURE, zero model calls, zero cost", async () => {
  const r = await ask({ question: "2028년 대선 누가 이길까?", lang: "ko" });
  assert.equal(r.status, 200);
  assert.equal(r.json.guard.code, "REFUSE_FUTURE");
  assert.equal(r.json.model, "scope_guard");
  assert.deepEqual(r.json.steps, []);
  assert.equal(r.json.usage.model_calls, 0);
  assert.equal(r.json.usage.cost_usd, 0);
  assert.equal(metaRequests.length, 0);
});

test("out-of-scope election guard: INVALID_ELECTION before the model", async () => {
  const r = await ask({ question: "22대 대선 서울특별시|종로구 투표율은?", lang: "ko" });
  assert.equal(r.json.guard.code, "INVALID_ELECTION");
  assert.match(r.json.answer, /INVALID_ELECTION/);
  assert.equal(metaRequests.length, 0);
});

test("happy path: one tool call, then the answer; figures and citation come from the tool", async () => {
  scriptMeta([
    { output: [fnCall("turnout", { election: 21, district_key: JONGNO }, "call_1")] },
    { output: [message("종로구 2025년 투표율은 64.33%입니다.")] },
  ]);
  const r = await ask({ question: "2025년 종로구 투표율은?", lang: "ko" });
  assert.equal(r.status, 200);
  assert.equal(r.json.model, "muse-spark-1.3");
  assert.equal(r.json.fallback, false);
  assert.equal(r.json.steps.length, 1);
  assert.equal(r.json.steps[0].data.turnout_pct, 64.3333);
  assert.deepEqual(r.json.citations.map((c: Any) => c.election), [21]);
  // The tool result went back to the model under the same call_id.
  const second = metaRequests[1].input;
  assert.ok(second.some((x: Any) => x.type === "function_call_output" && x.call_id === "call_1"));
});

test("request to Meta: model, temperature 0, five tools, Korean language block", async () => {
  scriptMeta([{ output: [message("ok")] }]);
  await ask({ question: "What was turnout in Jongno in 2025?", lang: "ko" });
  const body = metaRequests[0];
  assert.equal(body.model, "muse-spark-1.3");
  assert.equal(body.temperature, 0);
  assert.deepEqual(body.tools.map((t: Any) => t.name).sort(), ["margin", "precinct_lookup", "sheet_lookup", "swing_calculation", "turnout"]);
  assert.match(body.instructions, /^ANSWER LANGUAGE: Korean/);
});

test("language toggle: lang=en sends the English block; no lang follows the question", async () => {
  scriptMeta([{ output: [message("ok")] }, { output: [message("ok")] }]);
  await ask({ question: "2025년 종로구 투표율은?", lang: "en" });
  await ask({ question: "2025년 종로구 투표율은?" });
  assert.match(metaRequests[0].instructions, /^ANSWER LANGUAGE: English/);
  assert.match(metaRequests[1].instructions, /^Answer in the language the user asked in/);
});

test("usage: tokens, cost and BigQuery bytes are on the response and in one log line", async () => {
  scriptMeta([
    { output: [fnCall("turnout", { election: 21, district_key: JONGNO })] },
    { output: [message("ok")] },
  ]);
  const before = bigQueryCalls.length;
  const r = await ask({ question: "2025년 종로구 투표율은?", lang: "ko" });
  const u = r.json.usage;
  assert.equal(u.model_calls, 2);
  assert.equal(u.input_tokens, 2000);
  assert.equal(u.cached_input_tokens, 400);
  assert.equal(u.output_tokens, 200);
  // Default muse-spark price: $1.25 in, $0.15 cached in, $4.25 out per 1M.
  const llm = (1600 * 1.25 + 400 * 0.15 + 200 * 4.25) / 1e6;
  assert.equal(u.cost_llm_usd, Math.round(llm * 1e6) / 1e6);
  assert.equal(u.bq_queries, bigQueryCalls.length - before);
  assert.equal(u.cost_complete, true);
  const line = r.logs.find((l: Any) => l && l.event === "agent_usage");
  assert.ok(line, "one agent_usage log line");
  assert.equal(line.cost_usd, u.cost_usd);
  assert.equal(line.question, undefined, "question text is not logged unless LOG_QUESTIONS=1");
  assert.match(line.q_sha256, /^[0-9a-f]{16}$/);
});

test("a tool error is answered by the same model, not treated as a failure", async () => {
  scriptMeta([
    { output: [fnCall("turnout", { election: 21, sigungu: "중구" })] },
    { output: [message("어느 시도의 중구인지 알려 주세요.")] },
  ]);
  const r = await ask({ question: "2025년 중구 투표율은?", lang: "ko" });
  assert.equal(r.json.fallback, false);
  assert.equal(r.json.steps[0].ok, false);
  assert.equal(r.json.steps[0].error.code, "AMBIGUOUS_DISTRICT");
  assert.equal(r.json.usage.tool_errors, 1);
  assert.equal(geminiCalls.length, 0);
});

test("an unknown tool name is reported back to the model as UNKNOWN_TOOL", async () => {
  scriptMeta([
    { output: [fnCall("web_search", { q: "turnout" })] },
    { output: [message("ok")] },
  ]);
  const r = await ask({ question: "2025년 종로구 투표율은?", lang: "ko" });
  assert.equal(r.json.steps[0].error.code, "UNKNOWN_TOOL");
});

test(`tool budget: calls past ${MAX_TOOL_CALLS} are refused without touching BigQuery`, async () => {
  const calls = Array.from({ length: MAX_TOOL_CALLS + 4 }, () => fnCall("turnout", { election: 21, district_key: JONGNO }));
  scriptMeta([{ output: calls }, { output: [message("ok")] }]);
  const before = bigQueryCalls.length;
  const r = await ask({ question: "2025년 종로구 투표율은?", lang: "ko" });
  // A turnout-by-key call is 2 queries (resolve + aggregate); refused calls add none.
  assert.equal(bigQueryCalls.length - before, MAX_TOOL_CALLS * 2);
  const codes = r.json.steps.map((s: Any) => (s.ok ? "ok" : s.error.code));
  assert.equal(codes.filter((c: string) => c === "ok").length, MAX_TOOL_CALLS);
  assert.equal(codes.filter((c: string) => c === "TOOL_BUDGET_EXCEEDED").length, 4);
});

test("loop cap: a model that never stops calling tools makes at most 5 Meta calls, then falls back", async () => {
  scriptMeta([{ output: [fnCall("turnout", { election: 21 })] }], { repeatLast: true });
  setGeminiHandler(() => ({ candidates: [{ content: { parts: [{ text: "fallback answer" }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }));
  const r = await ask({ question: "2025년 전국 투표율은?", lang: "ko" });
  assert.equal(metaRequests.length, 5);
  assert.equal(r.json.fallback, true);
  assert.equal(r.json.fallback_reason, "Meta Model API returned no final answer.");
});

test("Meta API error: Gemini answers with the same tools, labelled as fallback", async () => {
  scriptMeta([{ status: 500 }]);
  let turn = 0;
  setGeminiHandler(() => {
    turn += 1;
    // Vertex returns integer enums as strings ("21"); the tools coerce them.
    if (turn === 1) return { candidates: [{ content: { parts: [{ functionCall: { name: "margin", args: { election: "21", district_key: JONGNO } } }] } }] };
    return { candidates: [{ content: { parts: [{ text: "이재명 후보가 160표 차로 이겼습니다." }] } }] };
  });
  const r = await ask({ question: "2025년 종로구에서 누가 이겼나요?", lang: "ko" });
  assert.equal(r.status, 200);
  assert.equal(r.json.fallback, true);
  assert.equal(r.json.model, "gemini-2.5-flash");
  assert.equal(r.json.fallback_reason, "Meta Model API error (500).");
  assert.equal(r.json.steps[0].data.margin_votes, 160);
  assert.match(r.json.source, /^Gemini \(fallback\)/);
  // Gemini declarations carry string enums (Vertex rejects numeric ones).
  const decl = (geminiCalls[0] as Any).config.tools[0].functionDeclarations.find((d: Any) => d.name === "turnout");
  assert.deepEqual(decl.parameters.properties.election.enum, ["18", "19", "20", "21"]);
});

test("both models fail: 502 with both reasons, no made-up answer", async () => {
  scriptMeta([{ status: 429 }]);
  setGeminiHandler(() => { throw new Error("quota"); });
  const r = await ask({ question: "2025년 종로구 투표율은?", lang: "ko" });
  assert.equal(r.status, 502);
  assert.equal(r.json.answer, undefined);
  assert.equal(r.json.meta_error, "Meta Model API error (429).");
  assert.equal(r.json.gemini_error, "quota");
});

test("rate limit: the 21st request from one address within a minute gets 429", async () => {
  let last = 0;
  for (let i = 0; i < 21; i++) last = (await ask({ question: "2028년 대선 누가 이길까?" }, "192.0.2.77")).status;
  assert.equal(last, 429);
});
