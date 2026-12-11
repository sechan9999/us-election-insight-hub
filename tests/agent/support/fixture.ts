// Synthetic kr_precinct / district_map fixture and a SQL router for the fake
// BigQuery client. The numbers are small and made up so a test can check the
// tools' arithmetic by hand; they are NOT real results. Real gold values live
// in evals/*.jsonl and are checked by the live smoke eval.
//
// The router recognises each query shape tools.ts sends (12 shapes). A query
// it does not recognise throws, so a change to the SQL in tools.ts shows up
// here as a failing test instead of passing silently.

import type { QueryOptions } from "./fake-bigquery";

export type MapRow = { election: number; district_key: string; sido: string; sigungu: string; mapping_type: string };
export type FactRow = {
  election: number; district_key: string; sido: string; sigungu: string; eupmyeondong: string;
  precinct: string; source_row_number: number; unit_type: "precinct" | "early_vote" | "special";
  electorate: number; votes_cast: number; total_valid: number; invalid_votes: number; abstentions: number;
  candidate_key: string; candidate_label_as_published: string; party: string | null; votes: number;
};

export const MAP: MapRow[] = [];
export const FACTS: FactRow[] = [];
let rowNo = 0;

type Unit = {
  sigungu?: string; precinct: string; unit_type: FactRow["unit_type"]; electorate: number;
  invalid: number; votes: Record<string, number>;
  // Only for the corrupt-data fixture: a total_valid that disagrees with the votes.
  total_valid_override?: number;
};

function addDistrict(election: number, key: string, mapping: string, units: Unit[]): void {
  const [sido, keySigungu] = key.split("|");
  const published = new Set<string>();
  for (const u of units) {
    const sigungu = u.sigungu ?? keySigungu;
    published.add(sigungu);
    const valid = Object.values(u.votes).reduce((a, b) => a + b, 0);
    const total_valid = u.total_valid_override ?? valid;
    const votes_cast = total_valid + u.invalid;
    rowNo += 1;
    for (const [cand, v] of Object.entries(u.votes)) {
      FACTS.push({
        election, district_key: key, sido, sigungu, eupmyeondong: u.precinct.replace(/제\d+투$/, ""),
        precinct: u.precinct, source_row_number: rowNo, unit_type: u.unit_type,
        electorate: u.electorate, votes_cast, total_valid, invalid_votes: u.invalid,
        abstentions: Math.max(0, u.electorate - votes_cast),
        candidate_key: cand, candidate_label_as_published: cand, party: election === 20 ? null : "당", votes: v,
      });
    }
  }
  for (const sigungu of published) MAP.push({ election, district_key: key, sido, sigungu, mapping_type: mapping });
}

// ---- 서울특별시|종로구: the hand-checked district ----
// 21st: 3 units (precinct + early vote + special). Totals: electorate 1500,
// valid 950, invalid 15, cast 965 -> turnout 64.3333%.
// 이재명 480 (50.5263%), 김문수 320 (33.6842%), 이준석 150 (15.7895%).
// Margin 160 votes, 16.8421pp.
addDistrict(21, "서울특별시|종로구", "identical", [
  { precinct: "가회동제1투", unit_type: "precinct", electorate: 1500, invalid: 10, votes: { 이재명: 300, 김문수: 200, 이준석: 100 } },
  { precinct: "관내사전투표", unit_type: "early_vote", electorate: 0, invalid: 5, votes: { 이재명: 150, 김문수: 100, 이준석: 50 } },
  { precinct: "거소·선상투표", unit_type: "special", electorate: 0, invalid: 0, votes: { 이재명: 30, 김문수: 20, 이준석: 0 } },
]);
// 18th: 박근혜 500 (51.0204%), 문재인 480 (48.9796%). 안철수 did not run.
addDistrict(18, "서울특별시|종로구", "identical", [
  { precinct: "가회동제1투", unit_type: "precinct", electorate: 1300, invalid: 20, votes: { 박근혜: 500, 문재인: 480 } },
]);
// 19th: 문재인 400 (44.4444%), 안철수 250 (27.7778%), 홍준표 200 (22.2222%), 심상정 50 (5.5556%).
addDistrict(19, "서울특별시|종로구", "identical", [
  { precinct: "가회동제1투", unit_type: "precinct", electorate: 1400, invalid: 10, votes: { 문재인: 400, 홍준표: 200, 안철수: 250, 심상정: 50 } },
]);
// 20th: 윤석열 450 (50%), 이재명 430 (47.7778%), 심상정 20 (2.2222%). No 안철수 row (withdrew).
addDistrict(20, "서울특별시|종로구", "identical", [
  { precinct: "가회동제1투", unit_type: "precinct", electorate: 1450, invalid: 10, votes: { 윤석열: 450, 이재명: 430, 심상정: 20 } },
]);

// ---- 경기도|부천시: merged in 18 and 21 (three published sigungu), one unit in 19/20 ----
for (const e of [18, 21]) {
  const c = e === 18 ? ["박근혜", "문재인"] : ["이재명", "김문수", "이준석"];
  addDistrict(e, "경기도|부천시", "merged", ["소사구", "오정구", "원미구"].map((g, i) => ({
    sigungu: `부천시${g}`, precinct: `${g}제1투`, unit_type: "precinct" as const, electorate: 1000 + i * 100, invalid: 5,
    votes: Object.fromEntries(c.map((n, j) => [n, 300 - j * 80 + i * 10])),
  })));
}
addDistrict(19, "경기도|부천시", "identical", [
  { sigungu: "부천시", precinct: "심곡본동제1투", unit_type: "precinct", electorate: 3000, invalid: 10, votes: { 문재인: 900, 홍준표: 500, 안철수: 600, 심상정: 200 } },
]);
addDistrict(20, "경기도|부천시", "identical", [
  { sigungu: "부천시", precinct: "심곡본동제1투", unit_type: "precinct", electorate: 3100, invalid: 10, votes: { 윤석열: 1000, 이재명: 1300, 심상정: 60 } },
]);

// ---- Two 중구s (ambiguous bare name), two 광주s, 세종 ----
const generic: [string, number][] = [
  ["서울특별시|중구", 800], ["인천광역시|중구", 900], ["광주광역시|동구", 700],
  ["경기도|광주시", 1200], ["세종특별자치시|세종특별자치시", 1600],
];
const CANDS: Record<number, string[]> = { 18: ["박근혜", "문재인"], 19: ["문재인", "홍준표", "안철수", "심상정"], 20: ["윤석열", "이재명", "심상정"], 21: ["이재명", "김문수", "이준석"] };
for (const [key, base] of generic) {
  for (const e of [18, 19, 20, 21]) {
    // 세종 has no 심상정 row in the 20th, so a 19->20 심상정 ranking has
    // exactly one district where the candidate ran in only one election.
    const cands = CANDS[e].filter((n) => !(key.startsWith("세종") && e === 20 && n === "심상정"));
    addDistrict(e, key, "identical", [{
      precinct: "제1투", unit_type: "precinct", electorate: base * 2, invalid: 3,
      votes: Object.fromEntries(cands.map((n, j) => [n, Math.round(base / (j + 1)) + e])),
    }]);
  }
}

// ---- Corrupt district: total_valid disagrees with the candidate votes ----
addDistrict(21, "경상남도|테스트군", "identical", [
  { precinct: "제1투", unit_type: "precinct", electorate: 500, invalid: 0, votes: { 이재명: 100, 김문수: 100 }, total_valid_override: 250 },
]);

// ---------------- SQL router ----------------

const p = (o: QueryOptions, k: string) => (o.params ?? {})[k];
const distinct = <T>(rows: T[]): T[] => {
  const seen = new Set<string>();
  return rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; });
};
const unitKey = (r: FactRow) => [r.election, r.district_key, r.sido, r.sigungu, r.eupmyeondong, r.precinct, r.source_row_number, r.unit_type].join("\u0001");
function units(rows: FactRow[]): FactRow[] {
  const m = new Map<string, FactRow>();
  for (const r of rows) if (!m.has(unitKey(r))) m.set(unitKey(r), r);
  return [...m.values()];
}
const sum = (rows: FactRow[], k: keyof FactRow) => rows.reduce((a, r) => a + (r[k] as number), 0);

export const unrecognisedSql: string[] = [];

export function route(o: QueryOptions): Record<string, unknown>[] {
  const sql = o.query.replace(/\s+/g, " ");
  const el = p(o, "election") as number | undefined;

  // 1. resolveDistrict by district_key
  if (/SELECT DISTINCT sido, sigungu, mapping_type FROM \S*district_map\S* WHERE election = @election AND district_key = @district_key/.test(sql)) {
    return distinct(MAP.filter((m) => m.election === el && m.district_key === p(o, "district_key"))
      .map(({ sido, sigungu, mapping_type }) => ({ sido, sigungu, mapping_type })));
  }
  // 2. resolveDistrict by sido + sigungu
  if (/SELECT district_key, mapping_type FROM \S*district_map\S* WHERE election = @election AND sido = @sido AND sigungu = @sigungu/.test(sql)) {
    return MAP.filter((m) => m.election === el && m.sido === p(o, "sido") && m.sigungu === p(o, "sigungu"))
      .map(({ district_key, mapping_type }) => ({ district_key, mapping_type }));
  }
  // 3. fallbackRows (prefix / harmonized-key match)
  if (/STARTS_WITH\(sigungu, @term\)/.test(sql)) {
    const term = p(o, "term") as string;
    const sido = p(o, "sido") as string | undefined;
    return distinct(MAP.filter((m) => m.election === el && (!sido || m.sido === sido)
      && (m.district_key === `${m.sido}|${term}` || m.sigungu.startsWith(term)))
      .map(({ district_key, sido, sigungu, mapping_type }) => ({ district_key, sido, sigungu, mapping_type })));
  }
  // 4. sigungu suggestions for NOT_FOUND
  if (/SELECT DISTINCT sigungu FROM \S*district_map\S* WHERE election = @election AND sido = @sido ORDER BY sigungu(?: LIMIT \d+)?$/.test(sql.trim())) {
    return [...new Set(MAP.filter((m) => m.election === el && m.sido === p(o, "sido")).map((m) => m.sigungu))].sort().map((sigungu) => ({ sigungu }));
  }
  // 4b. district_key suggestions for a near-miss key
  if (/SELECT DISTINCT district_key FROM \S*district_map\S* WHERE election = @election AND sido = @sido ORDER BY district_key$/.test(sql.trim())) {
    return [...new Set(MAP.filter((m) => m.election === el && m.sido === p(o, "sido")).map((m) => m.district_key))].sort().map((district_key) => ({ district_key }));
  }
  // 5. resolveDistrict by bare sigungu
  if (/SELECT DISTINCT district_key, sido FROM \S*district_map\S* WHERE election = @election AND sigungu = @sigungu/.test(sql)) {
    return distinct(MAP.filter((m) => m.election === el && m.sigungu === p(o, "sigungu")).map(({ district_key, sido }) => ({ district_key, sido })));
  }
  // 6. aggregate (district or one precinct)
  if (/WITH units AS \( SELECT DISTINCT .* cand AS/.test(sql)) {
    // The fake computes the counts itself, so at least pin the unit-type
    // literals the real SQL must use (a typo there would zero a count live).
    for (const lit of ["unit_type = 'precinct'", "unit_type = 'early_vote'", "unit_type = 'special'"]) {
      if (!sql.includes(lit)) { unrecognisedSql.push(sql); throw new Error(`fake BigQuery: aggregate SQL lacks ${lit}`); }
    }
    const precinct = p(o, "precinct") as string | undefined;
    const rows = FACTS.filter((r) => r.election === el && r.district_key === p(o, "district_key")
      && (!precinct || (r.precinct === precinct && r.unit_type === "precinct")));
    if (!rows.length) return [];
    const u = units(rows);
    const t = {
      electorate: sum(u, "electorate"), votes_cast: sum(u, "votes_cast"), total_valid: sum(u, "total_valid"),
      invalid_votes: sum(u, "invalid_votes"), abstentions: sum(u, "abstentions"), unit_count: u.length,
      precinct_count: u.filter((x) => x.unit_type === "precinct").length,
      early_count: u.filter((x) => x.unit_type === "early_vote").length,
      special_count: u.filter((x) => x.unit_type === "special").length,
    };
    const byCand = new Map<string, { candidate_key: string; candidate_label_as_published: string; party: string | null; votes: number }>();
    for (const r of rows) {
      const c = byCand.get(r.candidate_key) ?? { candidate_key: r.candidate_key, candidate_label_as_published: r.candidate_label_as_published, party: r.party, votes: 0 };
      c.votes += r.votes;
      byCand.set(r.candidate_key, c);
    }
    return [...byCand.values()].sort((a, b) => b.votes - a.votes).map((c) => ({ ...c, ...t }));
  }
  // 7. precinct suggestions for PRECINCT_NOT_FOUND
  if (/SELECT DISTINCT precinct FROM \S*kr_precinct\S* WHERE election = @election AND district_key = @district_key AND unit_type = 'precinct'/.test(sql)) {
    return [...new Set(FACTS.filter((r) => r.election === el && r.district_key === p(o, "district_key") && r.unit_type === "precinct").map((r) => r.precinct))].sort().slice(0, 20).map((precinct) => ({ precinct }));
  }
  // 8. national turnout
  if (/SUM\(votes_cast\) AS votes_cast, COUNT\(\*\) AS unit_count FROM units/.test(sql)) {
    const u = units(FACTS.filter((r) => r.election === el));
    return [{ electorate: sum(u, "electorate"), votes_cast: sum(u, "votes_cast"), unit_count: u.length }];
  }
  // 9. swing: does the district exist in election_b?
  if (/SELECT COUNT\(\*\) AS n FROM \S*district_map\S* WHERE election = @election AND district_key = @district_key/.test(sql)) {
    return [{ n: MAP.filter((m) => m.election === el && m.district_key === p(o, "district_key")).length }];
  }
  const ea = p(o, "ea"), eb = p(o, "eb");
  // 10. ranking: total valid per district per election
  if (/SUM\(total_valid\) AS tv FROM units GROUP BY district_key, election/.test(sql)) {
    const u = units(FACTS.filter((r) => r.election === ea || r.election === eb));
    const m = new Map<string, { district_key: string; election: number; tv: number }>();
    for (const r of u) {
      const k = `${r.district_key}:${r.election}`;
      const x = m.get(k) ?? { district_key: r.district_key, election: r.election, tv: 0 };
      x.tv += r.total_valid;
      m.set(k, x);
    }
    return [...m.values()];
  }
  // 11. ranking: candidate votes per district per election
  if (/SELECT election, district_key, candidate_key, SUM\(votes\) AS votes FROM \S*kr_precinct\S* WHERE election IN \(@ea, @eb\) GROUP BY election, district_key, candidate_key/.test(sql)) {
    const m = new Map<string, { election: number; district_key: string; candidate_key: string; votes: number }>();
    for (const r of FACTS.filter((r) => r.election === ea || r.election === eb)) {
      const k = `${r.election}:${r.district_key}:${r.candidate_key}`;
      const x = m.get(k) ?? { election: r.election, district_key: r.district_key, candidate_key: r.candidate_key, votes: 0 };
      x.votes += r.votes;
      m.set(k, x);
    }
    return [...m.values()];
  }
  // 12. ranking: published names for display
  if (/^ ?SELECT district_key, sido, sigungu FROM \S*district_map\S* WHERE election = @election ?$/.test(sql)) {
    return MAP.filter((m) => m.election === el).map(({ district_key, sido, sigungu }) => ({ district_key, sido, sigungu }));
  }
  unrecognisedSql.push(sql);
  throw new Error(`fake BigQuery: unrecognised SQL shape: ${sql.slice(0, 120)}`);
}
