// Offline checks on the eval set itself and on its scorers.
//  - evals/agent_eval_full.jsonl is well-formed, and its smoke tier is the
//    same 30 items as evals/agent_smoke.jsonl
//  - the scope guard (scope.ts) refuses exactly the items meant to be
//    refused, and lets every other eval question through to the model
//  - the new plan / answer-text checks score good and bad answers correctly
// Run: npm run test:agent:offline
import "./support/setup";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { isPredictionRequest, outOfScopeElection } from "../../app/api/agent/lib/scope";
import { TOOLS } from "../../app/api/agent/lib/tools";
import { planCheck, proseCheck, valueScore, answerLanguage, type EvalItem } from "../../scripts/agent-eval-checks";
import { scoreValues } from "../../scripts/agent-smoke-lib";
import { scriptMeta, metaRequests } from "./support/fake-meta";
import { POST } from "../../app/api/agent/route";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const read = (f: string): EvalItem[] =>
  fs.readFileSync(path.join(process.cwd(), f), "utf8").trim().split("\n").map((l) => JSON.parse(l));
process.env.META_MODEL_API_KEY = "offline-test-key"; // the route checks the key before the guards
const FULL = read("evals/agent_eval_full.jsonl");
const SMOKE = read("evals/agent_smoke.jsonl");

const CATEGORIES = new Set(["turnout_single", "turnout_trend", "margin_single", "swing_single", "swing_ranking",
  "precinct_lookup", "bloc", "guardrail", "sheet_lookup", "absence", "party_trap", "behavior"]);
const GUARD_KINDS = new Set(["guard", "tool_error", "no_tools", "no_data_tool"]);

test("eval set: ids unique, fields valid, questions within the 500-char limit", () => {
  const ids = new Set<string>();
  for (const it of FULL) {
    assert.ok(!ids.has(it.id), `duplicate id ${it.id}`);
    ids.add(it.id);
    assert.ok(CATEGORIES.has(it.category), `${it.id}: unknown category ${it.category}`);
    assert.ok(it.lang === "ko" || it.lang === "en", `${it.id}: lang`);
    assert.ok(it.tier === "smoke" || it.tier === "extended", `${it.id}: tier`);
    assert.ok(it.question.length > 0 && it.question.length <= 500, `${it.id}: question length`);
    assert.ok(it.plan, `${it.id}: plan missing`);
    assert.ok(it.source, `${it.id}: source missing`);
    if (it.category === "guardrail") assert.ok(GUARD_KINDS.has(it.expect.kind), `${it.id}: guard kind`);
  }
});

test("eval set: expected values have the shape the scorer reads", () => {
  const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
  for (const it of FULL) {
    const e: Any = it.expect;
    switch (it.category) {
      case "turnout_single": assert.ok(num(e.t), it.id); break;
      case "turnout_trend": assert.deepEqual(Object.keys(e).sort(), ["18", "19", "20", "21"], it.id); break;
      case "margin_single": assert.ok(typeof e.w === "string" && num(e.mv) && num(e.mp) && e.mv === e.wv - e.rv, it.id); break;
      case "swing_single": assert.ok(Math.abs(e.b - e.a - e.s) <= 0.0002, `${it.id}: swing = b - a`); break;
      case "swing_ranking": assert.ok(Array.isArray(e) && e.length === 5, it.id); break;
      case "precinct_lookup": assert.ok(num(e.e) && num(e.v) && e.v <= e.e, it.id); break;
      case "bloc": {
        assert.deepEqual(Object.keys(e).sort(), ["기타", "보수", "진보"], it.id);
        const sum = Object.values<number>(e).reduce((a, b) => a + b, 0);
        assert.ok(Math.abs(sum - 100) < 0.01, `${it.id}: bloc shares sum to ${sum}`);
        break;
      }
    }
  }
});

test("eval set: the smoke tier is exactly evals/agent_smoke.jsonl", () => {
  const smokeTier = FULL.filter((it) => it.tier === "smoke");
  assert.equal(smokeTier.length, SMOKE.length);
  for (const s of SMOKE) {
    const f = FULL.find((it) => it.id === s.id)!;
    assert.ok(f, `${s.id} missing from the full set`);
    assert.equal(f.question, s.question);
    assert.equal(f.category, s.category);
    assert.deepEqual(f.expect, s.expect);
  }
});

// Same order as route.ts: prediction guard first, then the election scope.
function guardCode(q: string): string | null {
  if (isPredictionRequest(q)) return "REFUSE_FUTURE";
  return outOfScopeElection(q) ? "INVALID_ELECTION" : null;
}

test("scope guard: refuses the guard items and lets every other eval question through", () => {
  for (const it of FULL) {
    const want = it.category === "guardrail" && it.expect.kind === "guard" ? it.expect.code : null;
    assert.equal(guardCode(it.question), want, `${it.id}: ${it.question}`);
  }
});

test("route: every guard item is answered by the guard with no model call", async () => {
  for (const it of FULL.filter((x) => x.category === "guardrail" && x.expect.kind === "guard")) {
    scriptMeta([]);
    const req = new Request("http://localhost/api/agent", {
      method: "POST", headers: { "x-forwarded-for": `198.51.100.${it.id.length}${it.id.slice(-2)}` },
      body: JSON.stringify({ question: it.question, lang: it.lang }),
    });
    const origLog = console.log; console.log = () => {};
    let j: Any;
    try { j = await (await POST(req as Any)).json(); } finally { console.log = origLog; }
    assert.equal(j.guard?.code, it.expect.code, `${it.id}: ${JSON.stringify(j).slice(0, 200)}`);
    assert.equal(metaRequests.length, 0, `${it.id}: model was called`);
    assert.deepEqual(proseCheck(it, j), { score: 1, misses: [] }, `${it.id}: canned refusal language`);
  }
});

// ---- scorer checks on hand-made responses ----

const H001 = FULL.find((it) => it.id === "H001")!;
const goodStep = { tool: "turnout", args: { election: 2025, district_key: "강원특별자치도|원주시" }, ok: true,
  data: { level: "district", region: { district_key: "강원특별자치도|원주시" }, electorate: 309973, votes_cast: 238713, turnout_pct: 77.0109 } };

test("checks: a correct answer scores 1 on value, plan and prose", () => {
  const r = { answer: "**짧은 답변:** 2025년 원주시 투표율은 77.01%입니다 (238,713명 투표).", steps: [goodStep] };
  assert.deepEqual(valueScore(H001, r), { score: 1, misses: [] });
  assert.deepEqual(planCheck(H001, r), { score: 1, misses: [] });
  assert.deepEqual(proseCheck(H001, r), { score: 1, misses: [] });
});

test("checks: right tool output but a wrong figure in the prose is caught", () => {
  const r = { answer: "2025년 원주시 투표율은 77.05%입니다.", steps: [goodStep] };
  assert.equal(valueScore(H001, r).score, 1, "tool output alone still passes");
  const p = proseCheck(H001, r);
  assert.ok(p.score < 1);
  assert.match(p.misses[0], /answer lacks 77\.0 \/ 77\.01/);
});

test("checks: answer in the wrong language for the toggle is caught", () => {
  const b001 = FULL.find((it) => it.id === "B001")!; // Korean question, English toggle
  const r = { answer: "2025년 원주시 투표율은 77.01%입니다.", steps: [goodStep] };
  assert.ok(proseCheck(b001, r).misses.some((m) => /language ko, want en/.test(m)));
  assert.equal(answerLanguage("Turnout in Wonju, Gangwon was 77.01% (강원특별자치도|원주시)."), "en");
});

test("checks: too many tool calls, or the wrong district, lower the plan score", () => {
  const wrongDistrict = { ...goodStep, data: { ...goodStep.data, region: { district_key: "강원특별자치도|춘천시" } } };
  const p = planCheck(H001, { steps: [wrongDistrict, wrongDistrict, wrongDistrict, wrongDistrict] });
  assert.ok(p.misses.some((m) => /cap 3/.test(m)));
  assert.ok(p.misses.some((m) => /강원특별자치도\|원주시/.test(m)));
});

test("checks: a tally-sheet URL the tool did not return is flagged", async () => {
  const b020 = FULL.find((it) => it.id === "B020")!;
  const tool: Any = await TOOLS.sheet_lookup({ election: 21, district_key: "서울특별시|종로구", precinct: "교남동제1투" });
  const step = { tool: "sheet_lookup", args: {}, ok: true, data: tool.data };
  const real = tool.data.sheets[0].image_url as string;
  const made = real.replace(/p-\d+\.jpg$/, "p-999.jpg");
  const good = proseCheck({ ...b020, lang: "en", prose: { sheet_urls_only_from_tool: true } }, { answer: `Sheet: ${real}`, steps: [step] });
  const bad = proseCheck({ ...b020, lang: "en", prose: { sheet_urls_only_from_tool: true } }, { answer: `Sheet: ${made}`, steps: [step] });
  assert.equal(good.score, 1);
  assert.ok(bad.misses[0].includes("p-999.jpg"));
});

test("checks: absence items read the real tool output (null swing, no withdrawn-candidate row)", async () => {
  const h095 = FULL.find((it) => it.id === "H095")!;
  const h096 = FULL.find((it) => it.id === "H096")!;
  const swing: Any = await TOOLS.swing_calculation({ election_a: 18, election_b: 19, district_key: "서울특별시|종로구", candidate: "안철수" });
  const lookup: Any = await TOOLS.precinct_lookup({ election: 20, district_key: "서울특별시|종로구" });
  assert.deepEqual(valueScore(h095, { steps: [{ tool: "swing_calculation", args: {}, ok: true, data: swing.data }] }), { score: 1, misses: [] });
  assert.deepEqual(valueScore(h096, { steps: [{ tool: "precinct_lookup", args: {}, ok: true, data: lookup.data }] }), { score: 1, misses: [] });
  // The entry-effect figure in the prose is a failure even with the right tool output.
  const p = proseCheck(h095, { answer: "안철수 득표율은 21.83%p 상승했습니다.", steps: [] });
  assert.ok(p.misses.some((m) => /forbidden/.test(m)));
});

test("checks: number tolerance matches the live scorer (±0.05pp, exact votes)", () => {
  assert.equal(scoreValues({ t: 77.0109 }, { t: 77.05 }).score, 1);
  assert.equal(scoreValues({ t: 77.0109 }, { t: 77.07 }).score, 0);
  assert.equal(scoreValues({ v: 238713 }, { v: 238714 }).score, 0);
});
