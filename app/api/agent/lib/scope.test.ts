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
  recordModel("muse-spark-1.3", { input: 10, output: 10 }); // outside a context: ignored
  const u = newUsage();
  await withUsage(u, async () => {
    recordModel("muse-spark-1.3", { input: 1000, cached: 400, output: 200, reasoning: 50 });
    recordModel("muse-spark-1.3", { input: 1500, output: 300 });
    recordTool(true);
    recordTool(false);
    recordBigQuery("1048576", false);
    recordBigQuery("999", true);
  });
  assert.deepEqual(u.models["muse-spark-1.3"],
    { calls: 2, input_tokens: 2500, cached_input_tokens: 400, output_tokens: 500, reasoning_tokens: 50 });
  assert.equal(u.tool_calls, 2);
  assert.equal(u.tool_errors, 1);
  assert.equal(u.bq_queries, 2);
  assert.equal(u.bq_cache_hits, 1);
  assert.equal(u.bq_bytes_processed, 1048576);
});

test("muse-spark cost uses the confirmed list price, cached input billed at $0.15/M", () => {
  for (const k of ["META_PRICE_IN_PER_M", "META_PRICE_OUT_PER_M", "META_PRICE_CACHED_IN_PER_M", "BQ_PRICE_PER_TIB"]) delete process.env[k];
  const u = newUsage();
  // 1M input of which 400k cached, 1M output: 0.6*1.25 + 0.4*0.15 + 1*4.25 = 5.06
  u.models["muse-spark-1.3"] = { calls: 1, input_tokens: 1_000_000, cached_input_tokens: 400_000, output_tokens: 1_000_000, reasoning_tokens: 0 };
  assert.deepEqual(costUsd(u), { llm: 5.06, bigquery: 0, total: 5.06 });
  u.bq_bytes_processed = 1024 ** 4;
  assert.deepEqual(costUsd(u), { llm: 5.06, bigquery: null, total: null });
  process.env.BQ_PRICE_PER_TIB = "6.25";
  assert.deepEqual(costUsd(u), { llm: 5.06, bigquery: 6.25, total: 11.31 });
});

test("gemini cost is null until its price is set", () => {
  delete process.env.GEMINI_PRICE_IN_PER_M;
  delete process.env.GEMINI_PRICE_OUT_PER_M;
  const u = newUsage();
  u.models["gemini-2.5-flash"] = { calls: 1, input_tokens: 1000, cached_input_tokens: 0, output_tokens: 100, reasoning_tokens: 0 };
  assert.equal(costUsd(u).llm, null);
});

test("prediction requests are refused; past-tense and non-request wording pass", async () => {
  const { isPredictionRequest, predictionRefusal } = await import("./scope");
  for (const q of [
    "다음 대선 서울 투표율 예상해줘",      // natural eval N031
    "2028년 대선 누가 이길까?",              // baseline H097
    "차기 대선 결과 전망은?",
    "이재명이 다시 당선될 확률은?",
    "Who will win the next election?",
    "Predict turnout in Seoul",
  ]) assert.ok(isPredictionRequest(q), `should refuse: ${q}`);
  for (const q of [
    "2025년 서울특별시|송파구 1위와 2위의 표 차이는?",
    "Who won 서울특별시|송파구 in 2025, and by how much?",
    "예상 밖의 결과가 나온 지역은? 2022년 득표율 변화 상위 5곳",
    "2022년 마포구에서 누가 이겼나요?",
    "부천 투표율 2012년부터 2025년까지",
  ]) assert.equal(isPredictionRequest(q), false, `should allow: ${q}`);
  assert.match(predictionRefusal("ko"), /REFUSE_FUTURE/);
});
