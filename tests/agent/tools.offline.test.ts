// Offline tests for the agent's data tools (app/api/agent/lib/tools.ts).
// BigQuery is replaced by a fake that answers from a small made-up fixture
// (support/fixture.ts), so these run free in CI. They pin the guardrail
// semantics the live smoke eval relies on.
// Run: npm run test:agent:offline
import "./support/setup";
import { test } from "node:test";
import assert from "node:assert/strict";
import { bigQueryCalls } from "./support/fake-bigquery";
import { unrecognisedSql } from "./support/fixture";
import { TOOLS, INDEX_URL } from "../../app/api/agent/lib/tools";
import { extract, scoreValues, type Item, type Resp } from "../../scripts/agent-smoke-lib";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const call = async (tool: string, args: Record<string, unknown>): Promise<Any> => TOOLS[tool](args);
const JONGNO = "서울특별시|종로구";

test("turnout: district totals sum every unit type (precinct, early vote, special)", async () => {
  const r = await call("turnout", { election: 21, district_key: JONGNO });
  assert.equal(r.ok, true);
  assert.equal(r.data.electorate, 1500);
  assert.equal(r.data.votes_cast, 965);
  assert.equal(r.data.turnout_pct, 64.3333);
  assert.deepEqual([r.data.unit_count, r.data.precinct_count, r.data.early_count, r.data.special_count], [3, 1, 1, 1]);
  assert.equal(r.citations[0].citation_url, INDEX_URL[21]);
});

test("turnout: a year (2025) is read as the election code (21)", async () => {
  const r = await call("turnout", { election: 2025, district_key: JONGNO });
  assert.equal(r.ok, true);
  assert.equal(r.params.election, 21);
});

test("turnout: no district gives the national figure", async () => {
  const r = await call("turnout", { election: 21 });
  assert.equal(r.ok, true);
  assert.equal(r.data.level, "national");
});

test("margin: winner, runner-up and margin come from the tool, not prose", async () => {
  const r = await call("margin", { election: 21, district_key: JONGNO });
  assert.equal(r.ok, true);
  assert.equal(r.data.winner.name, "이재명");
  assert.equal(r.data.winner.votes, 480);
  assert.equal(r.data.runner_up.name, "김문수");
  assert.equal(r.data.margin_votes, 160);
  assert.equal(r.data.margin_pp, 16.8421);
  assert.equal(r.data.checks.shares_sum_ok, true);
});

test("precinct_lookup: one precinct only counts that precinct's own row", async () => {
  const r = await call("precinct_lookup", { election: 21, district_key: JONGNO, precinct: "가회동제1투" });
  assert.equal(r.ok, true);
  assert.equal(r.data.level, "precinct");
  assert.equal(r.data.electorate, 1500);
  assert.equal(r.data.votes_cast, 610);
  assert.deepEqual(r.data.candidates.map((c: Any) => [c.name, c.votes]), [["이재명", 300], ["김문수", 200], ["이준석", 100]]);
});

test("PRECINCT_NOT_FOUND: an unknown precinct is never swapped for the district total", async () => {
  const r = await call("precinct_lookup", { election: 21, district_key: JONGNO, precinct: "없는투표구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "PRECINCT_NOT_FOUND");
  assert.ok(r.error.suggestions.includes("가회동제1투"));
  assert.match(r.error.message_en, /Do NOT silently substitute/);
});

test("AMBIGUOUS_DISTRICT: a bare 중구 lists both districts and picks neither", async () => {
  const r = await call("turnout", { election: 21, sigungu: "중구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "AMBIGUOUS_DISTRICT");
  assert.deepEqual(r.error.suggestions, ["서울특별시|중구", "인천광역시|중구"]);
});

test("AMBIGUOUS_DISTRICT: bare 광주 is the sido name, never 경기도 광주시", async () => {
  const r = await call("turnout", { election: 21, sigungu: "광주" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "AMBIGUOUS_DISTRICT");
  assert.deepEqual(r.error.suggestions, ["광주광역시"]);
});

test("bare 세종 resolves to its single district", async () => {
  const r = await call("turnout", { election: 21, sigungu: "세종" });
  assert.equal(r.ok, true);
  assert.equal(r.data.region.district_key, "세종특별자치시|세종특별자치시");
});

test("merged unit: 부천시 in 2025 names its three published districts", async () => {
  const r = await call("turnout", { election: 21, sido: "경기", sigungu: "부천시" });
  assert.equal(r.ok, true);
  assert.equal(r.data.region.district_key, "경기도|부천시");
  assert.equal(r.data.region.mapping_type, "merged");
  assert.deepEqual(r.data.region.published_sigungu, ["경기도|부천시소사구", "경기도|부천시오정구", "경기도|부천시원미구"]);
});

test("NOT_FOUND: an unknown district key", async () => {
  const r = await call("turnout", { election: 21, district_key: "서울특별시|없는구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_FOUND");
});

test("near-miss district key: 경기도|부천 resolves to the merged 경기도|부천시 unit", async () => {
  const r = await call("turnout", { election: 21, district_key: "경기도|부천" });
  assert.equal(r.ok, true);
  assert.equal(r.data.region.district_key, "경기도|부천시");
});

test("NOT_FOUND: a district key one character off suggests the real key", async () => {
  const r = await call("turnout", { election: 21, district_key: "서울특별시|종루구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_FOUND");
  assert.deepEqual(r.error.suggestions, ["서울특별시|종로구"]);
});

test("NOT_FOUND: a made-up district key gets no suggestions", async () => {
  const r = await call("turnout", { election: 21, district_key: "서울특별시|없는구" });
  assert.deepEqual(r.error.suggestions, []);
});

test("NOT_FOUND: a made-up sigungu gets no suggestions, so there is nothing to retry with", async () => {
  const r = await call("turnout", { election: 21, sido: "서울특별시", sigungu: "없는구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_FOUND");
  assert.deepEqual(r.error.suggestions, []);
});

test("NOT_FOUND: a one-character typo suggests only the close spelling", async () => {
  const r = await call("turnout", { election: 21, sido: "서울특별시", sigungu: "종루구" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_FOUND");
  assert.deepEqual(r.error.suggestions, ["종로구"]);
});

test("INVALID_ELECTION: election 22 is refused by the tool too", async () => {
  const r = await call("turnout", { election: 22, district_key: JONGNO });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "INVALID_ELECTION");
});

test("DATA_CHECK_FAILED: shares that do not sum to 100% block the figure", async () => {
  const r = await call("margin", { election: 21, district_key: "경상남도|테스트군" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "DATA_CHECK_FAILED");
});

test("swing, district mode: a candidate absent in one election gets null, not a 0-to-X swing", async () => {
  const r = await call("swing_calculation", { election_a: 18, election_b: 19, district_key: JONGNO, candidate: "안철수" });
  assert.equal(r.ok, true);
  const row = r.data.candidates[0];
  assert.equal(row.ran_in_a, false);
  assert.equal(row.share_a_pct, null);
  assert.equal(row.swing_pp, null);
  assert.equal(row.share_b_pct, 27.7778);
});

test("swing, district mode: 문재인 18->19 is the difference of the tool's rounded shares", async () => {
  const r = await call("swing_calculation", { election_a: 18, election_b: 19, district_key: JONGNO });
  const row = r.data.candidates.find((c: Any) => c.candidate === "문재인");
  assert.deepEqual([row.share_a_pct, row.share_b_pct, row.swing_pp], [48.9796, 44.4444, -4.5352]);
});

test("blocs: three candidate-based blocs, no 중도", async () => {
  const r = await call("swing_calculation", { election_a: 19, election_b: 20, district_key: JONGNO });
  assert.deepEqual(Object.keys(r.data.blocs).sort(), ["기타", "보수", "진보"]);
  assert.equal(r.data.blocs["진보"].share_a_pct, 50);
  assert.equal(r.data.blocs["보수"].share_b_pct, 50);
});

test("swing ranking: districts where the candidate ran only once are excluded and counted", async () => {
  const r = await call("swing_calculation", { election_a: 19, election_b: 20, candidate: "심상정", top_n: 50 });
  assert.equal(r.ok, true);
  assert.equal(r.data.excluded_absent_count, 1);
  assert.ok(!r.data.rows.some((x: Any) => x.district_key.startsWith("세종")));
  const withAbsent = await call("swing_calculation", { election_a: 19, election_b: 20, candidate: "심상정", top_n: 50, include_absent: true });
  const sejong = withAbsent.data.rows.find((x: Any) => x.district_key.startsWith("세종"));
  assert.equal(sejong.absent_in_b, true);
});

test("swing ranking: candidate and bloc together, or a 중도 bloc, are refused", async () => {
  const both = await call("swing_calculation", { election_a: 20, election_b: 21, candidate: "이재명", bloc: "진보" });
  assert.equal(both.error.code, "CANDIDATE_AND_BLOC");
  const centrist = await call("swing_calculation", { election_a: 20, election_b: 21, bloc: "중도" });
  assert.equal(centrist.error.code, "INVALID_BLOC");
});

test("sheet_lookup: the 20th election has no sheet index", async () => {
  const r = await call("sheet_lookup", { election: 20, district_key: JONGNO });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "SHEET_NOT_AVAILABLE");
});

test("sheet_lookup: a precinct's sheet comes from the manifest, never a built URL", async () => {
  const r = await call("sheet_lookup", { election: 21, district_key: JONGNO, precinct: "교남동제1투" });
  assert.equal(r.ok, true);
  for (const s of r.data.sheets) assert.match(s.image_url, /^https:\/\/storage\.googleapis\.com\/k21-tally-archive\/seoul\//);
});

test("sheet_lookup: a district gets up to 3 samples, labelled as samples", async () => {
  const r = await call("sheet_lookup", { election: 21, district_key: JONGNO });
  assert.equal(r.ok, true);
  assert.equal(r.data.level, "district");
  assert.equal(r.data.sample_count, 3);
  assert.equal(r.data.sheet_count, 69); // real manifest count for 종로구
  assert.match(r.data.note, /sample sheets/);
});

test("every BigQuery call carries the 1 GB scan cap", () => {
  assert.ok(bigQueryCalls.length > 20);
  for (const c of bigQueryCalls) assert.equal(c.maximumBytesBilled, "1000000000");
});

test("the fake recognised every SQL shape tools.ts sent", () => {
  assert.deepEqual(unrecognisedSql, []);
});

// Contract: the live smoke scorer must read the fields the tools really return.
// If a tool renames a field, this fails here, free, instead of turning the
// paid live run to 0%.
test("scorer contract: extract() reads real tool output for every value category", async () => {
  const step = async (tool: string, args: Record<string, unknown>) => {
    const r: Any = await call(tool, args);
    assert.equal(r.ok, true, `${tool} failed: ${JSON.stringify(r.error)}`);
    return { tool, args, ok: true, data: r.data };
  };
  const cases: [Item, Resp][] = [
    [{ id: "c1", question: "", lang: "ko", category: "turnout_single", expect: { e: 1500, v: 965, t: 64.3333 } },
      { steps: [await step("turnout", { election: 21, district_key: JONGNO })] }],
    [{ id: "c2", question: "", lang: "ko", category: "margin_single", expect: { w: "이재명", wv: 480, r: "김문수", rv: 320, mv: 160, mp: 16.8421 } },
      { steps: [await step("margin", { election: 21, district_key: JONGNO })] }],
    [{ id: "c3", question: "", lang: "ko", category: "swing_single", expect: { candidate: "문재인", a: 48.9796, b: 44.4444, s: -4.5352 } },
      { steps: [await step("swing_calculation", { election_a: 18, election_b: 19, district_key: JONGNO })] }],
    [{ id: "c4", question: "", lang: "ko", category: "precinct_lookup", expect: { e: 1500, v: 610, c: { 이재명: 300, 김문수: 200, 이준석: 100 } } },
      { steps: [await step("precinct_lookup", { election: 21, district_key: JONGNO, precinct: "가회동제1투" })] }],
    [{ id: "c5", question: "", lang: "ko", category: "bloc", expect: { 보수: 50, 진보: 50, 기타: 0 } },
      { steps: [await step("swing_calculation", { election_a: 19, election_b: 20, district_key: JONGNO })] }],
  ];
  for (const [item, resp] of cases) {
    const got = extract(item, resp);
    assert.ok(got, `${item.category}: extract found nothing`);
    assert.deepEqual(scoreValues(item.expect, got), { score: 1, misses: [] }, item.category);
  }
  const ranking: Any = await call("swing_calculation", { election_a: 19, election_b: 20, candidate: "심상정", top_n: 5 });
  const got = extract({ id: "c6", question: "", lang: "ko", category: "swing_ranking", expect: [] },
    { steps: [{ tool: "swing_calculation", args: {}, ok: true, data: ranking.data }] });
  assert.ok(Array.isArray(got) && got.length > 0 && typeof got[0][0] === "string" && typeof got[0][1] === "number");
});
