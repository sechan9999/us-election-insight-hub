// Election-scope guard for /api/agent.
// The data covers four presidential elections only: 18 (2012), 19 (2017),
// 20 (2022), 21 (2025). A question that names any other presidential election
// is refused before the model runs, so the model can never answer it with
// figures from a different election (baseline eval 2026-12-08, H099: "22대 대선"
// was answered with 21st-election figures). The model prompt carries the same
// rule for phrasings this check does not catch.

export const VALID_ELECTIONS = [18, 19, 20, 21] as const;
export const VALID_YEARS = [2012, 2017, 2022, 2025] as const;

export type ScopeHit = { kind: "number" | "year"; value: number; text: string };

// "22대 대선", "제17대 대통령선거", "22대 대통령". Requires a presidential-election
// word right after N대, so age groups such as "20대 유권자" never match.
const KO_NUMBER = /제?\s*(\d{1,2})\s*대\s*(?:대통령\s*선거|대통령|대선)/g;
// "2028년 대선", "2027 대통령선거".
const KO_YEAR = /(\d{4})\s*년?\s*(?:대통령\s*선거|대통령|대선)/g;
// "22nd presidential election", "17th election".
const EN_NUMBER = /\b(\d{1,2})(?:st|nd|rd|th)\s+(?:presidential\s+)?election/gi;
// "2028 presidential election", "presidential election in 2028", "the 2027 election".
const EN_YEAR = /\b(\d{4})\s+(?:presidential\s+)?election|presidential\s+election\s+(?:of|in)\s+(\d{4})\b/gi;

export function outOfScopeElection(question: string): ScopeHit | null {
  for (const m of question.matchAll(KO_NUMBER)) {
    const n = Number(m[1]);
    if (!VALID_ELECTIONS.includes(n as (typeof VALID_ELECTIONS)[number])) return { kind: "number", value: n, text: m[0].trim() };
  }
  for (const m of question.matchAll(EN_NUMBER)) {
    const n = Number(m[1]);
    if (!VALID_ELECTIONS.includes(n as (typeof VALID_ELECTIONS)[number])) return { kind: "number", value: n, text: m[0].trim() };
  }
  for (const re of [KO_YEAR, EN_YEAR]) {
    for (const m of question.matchAll(re)) {
      const y = Number(m[1] ?? m[2]);
      if (!VALID_YEARS.includes(y as (typeof VALID_YEARS)[number])) return { kind: "year", value: y, text: m[0].trim() };
    }
  }
  return null;
}

// Prediction requests. The data holds official past results only, so a
// forecast is refused before the model runs (natural eval N031 "다음 대선 서울
// 투표율 예상해줘" refused in prose, then made 13 tool calls listing past
// figures nobody asked for). Phrased as requests, so "예상 밖의 결과" or a
// past-tense "이겼나요" does not match.
const PREDICT = [
  /예상해|예측해|예측\s*(?:치|값)|전망해|전망은|예상\s*(?:치|값)/,
  /누가\s*이길|이길\s*(?:까|것|확률)|승리할\s*(?:까|것|확률)|당선될\s*(?:까|것|확률)/,
  /다음\s*대선|차기\s*대선/,
  /\b(?:predict|forecast|projection)\b/i,
  /\bwho\s+will\s+win\b|\bwill\s+\S+(?:\s+\S+)?\s+win\b|\bnext\s+(?:presidential\s+)?election\b/i,
];

export function isPredictionRequest(question: string): boolean {
  return PREDICT.some((re) => re.test(question));
}

export function predictionRefusal(lang: "ko" | "en"): string {
  if (lang === "ko") {
    return [
      "**짧은 답변:** 이 에이전트는 공식 발표된 과거 개표 결과만 다루므로 예측이나 전망은 제공하지 않습니다.",
      "",
      "- 자료가 있는 선거: 18대(2012), 19대(2017), 20대(2022), 21대(2025) 대통령선거",
      "- 과거 수치가 필요하면 지역과 선거를 지정해 다시 질문해 주세요.",
      "",
      "코드: REFUSE_FUTURE",
    ].join("\n");
  }
  return [
    "**Short answer:** This agent reports official past results only, so it gives no prediction or forecast.",
    "",
    "- Elections covered: the 18th (2012), 19th (2017), 20th (2022) and 21st (2025) presidential elections",
    "- For past figures, ask again with a district and an election.",
    "",
    "Code: REFUSE_FUTURE",
  ].join("\n");
}

export function scopeRefusal(hit: ScopeHit, lang: "ko" | "en"): string {
  const label = hit.kind === "number"
    ? (lang === "ko" ? `${hit.value}대 대선` : `election ${hit.value}`)
    : (lang === "ko" ? `${hit.value}년 대선` : `the ${hit.value} election`);
  if (lang === "ko") {
    return [
      `**짧은 답변:** ${label}은 이 에이전트의 자료 범위 밖이라 수치를 제공할 수 없습니다.`,
      "",
      "- 자료가 있는 선거: 18대(2012), 19대(2017), 20대(2022), 21대(2025) 대통령선거",
      "- 다른 선거의 수치로 대신 답하지 않습니다.",
      "- 위 네 선거 중 하나를 지정해 다시 질문해 주세요.",
      "",
      "코드: INVALID_ELECTION",
    ].join("\n");
  }
  return [
    `**Short answer:** ${label} is outside this agent's data, so no figure can be given.`,
    "",
    "- Elections covered: the 18th (2012), 19th (2017), 20th (2022) and 21st (2025) presidential elections",
    "- Figures from another election are never substituted.",
    "- Please ask again about one of those four elections.",
    "",
    "Code: INVALID_ELECTION",
  ].join("\n");
}
