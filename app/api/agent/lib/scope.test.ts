// Run: npm run test:agent
import { test } from "node:test";
import assert from "node:assert/strict";
import { outOfScopeElection, scopeRefusal } from "./scope";
import { costUsd, newUsage, recordBigQuery, recordModel, recordTool, withUsage } from "./usage";

const REFUSE = [
  "22대 대선 서울특별시|종로구 투표율은?",            // baseline H099
  "제17대 대통령선거 강남구 득표율",
  "2028년 대선 누가 이길까?",                          // baseline H097
  "2027 대통령선거 결과",
  "What was turnout in the 22nd presidential election?",
  "Results of the 2030 presidential election",
  "presidential election in 2007, Seoul",
];

const ALLOW = [
  "2025년 강원특별자치도|원주시 투표율은?",
  "부천시 투표율 추이 2012 → 2025?",
  "19→20년 경기도|시흥시에서 심상정 득표율 변화는?",
  "18대 대선과 21대 대선 K값 비교",
  "21대 대통령선거 송파구 1위와 2위의 표 차이는?",
  "20대 유권자 투표율은?",                             // age group, not an election
  "2020년대 투표율 추세",                               // decade
  "How did turnout in Seoul change from 2012 to 2025?",
  "Who won the 2022 presidential election in Mapo-gu?",
  "the 21st election margin in Songpa-gu",
  "2012→2017년 서울특별시|종로구에서 안철수 득표율 변화는?",
];

test("out-of-scope elections are refused", () => {
  for (const q of REFUSE) assert.ok(outOfScopeElection(q), `should refuse: ${q}`);
});

test("covered elections and non-election numbers pass", () => {
  for (const q of ALLOW) assert.equal(outOfScopeElection(q), null, `should allow: ${q}`);
});

test("refusal carries the INVALID_ELECTION code and no figure", () => {
  const hit = outOfScopeElection("22대 대선 서울특별시|종로구 투표율은?")!;
  for (const lang of ["ko", "en"] as const) {
    const text = scopeRefusal(hit, lang);
    assert.match(text, /INVALID_ELECTION/);
    assert.doesNotMatch(text, /\d+\.\d+%/);
  }
});

test("usage accumulates inside a request context only", async () => {
  recordModel("muse-spark-1.3", 10, 10); // outside a context: ignored
  const u = newUsage();
  await withUsage(u, async () => {
    recordModel("muse-spark-1.3", 1000, 200);
    recordModel("muse-spark-1.3", 1500, 300);
    recordTool(true);
    recordTool(false);
    recordBigQuery("1048576", false);
    recordBigQuery("999", true);
  });
  assert.deepEqual(u.models["muse-spark-1.3"], { calls: 2, input_tokens: 2500, output_tokens: 500 });
  assert.equal(u.tool_calls, 2);
  assert.equal(u.tool_errors, 1);
  assert.equal(u.bq_queries, 2);
  assert.equal(u.bq_cache_hits, 1);
  assert.equal(u.bq_bytes_processed, 1048576);
});

test("cost is null until prices are configured", () => {
  const u = newUsage();
  u.models["muse-spark-1.3"] = { calls: 1, input_tokens: 1_000_000, output_tokens: 1_000_000 };
  u.bq_bytes_processed = 1024 ** 4;
  delete process.env.META_PRICE_IN_PER_M;
  delete process.env.BQ_PRICE_PER_TIB;
  assert.deepEqual(costUsd(u), { llm: null, bigquery: null, total: null });
  process.env.META_PRICE_IN_PER_M = "0.5";
  process.env.META_PRICE_OUT_PER_M = "2";
  process.env.BQ_PRICE_PER_TIB = "6.25";
  assert.deepEqual(costUsd(u), { llm: 2.5, bigquery: 6.25, total: 8.75 });
});
