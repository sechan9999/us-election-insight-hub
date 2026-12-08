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
