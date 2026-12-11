// TypeScript port of kr_tools.py (Meta hackathon agent core, v1).
// Semantics are identical to the Python tools: same tables, same DISTINCT-units
// aggregates, same error codes, same bloc mapping, same deterministic checks.
// Differences from the Python original are noted inline (guardrail fix 2026-10-27).
// sheet_lookup (added 2026-11-03) is the exception to BigQuery: it reads the
// 21st-election sheet manifest (app/api/agent/lib/sheet_index_21.json, built
// from the archive digitization.csv) because the image URLs are file paths,
// not table rows. URLs come only from that manifest, never constructed.

import { BigQuery } from "@google-cloud/bigquery";
import * as fs from "node:fs";
import * as path from "node:path";
import { recordBigQuery } from "./usage";

const PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "electoral-hub-510410";
const TABLE = `\`${PROJECT}.elections.kr_precinct\``;
const MAP_TABLE = `\`${PROJECT}.elections.district_map\``;

export const ELECTION_YEARS: Record<number, number> = { 18: 2012, 19: 2017, 20: 2022, 21: 2025 };
export const INDEX_URL: Record<number, string> = {
  18: "https://storage.googleapis.com/k18-archive/index.html",
  19: "https://storage.googleapis.com/k19-archive/index.html",
  20: "https://storage.googleapis.com/k20-tally-archive/index.html",
  21: "https://storage.googleapis.com/k21-tally-archive/index.html",
};

const SD: Record<string, string> = {
  강원: "강원특별자치도", 강원도: "강원특별자치도", 경기: "경기도",
  경남: "경상남도", 경북: "경상북도", 광주: "광주광역시",
  대구: "대구광역시", 대전: "대전광역시", 부산: "부산광역시",
  서울: "서울특별시", 세종: "세종특별자치시", 울산: "울산광역시",
  인천: "인천광역시", 전남: "전라남도", 전북: "전북특별자치도",
  전라북도: "전북특별자치도", 제주: "제주특별자치도",
  충남: "충청남도", 충북: "충청북도",
};

// HK decisions 2026-10-27. 3 blocs (보수/진보/기타), no 중도. Candidate-based,
// never party-based. Key: `${election}:${candidate}`.
export const BLOC_MAP: Record<string, string> = {
  "18:박근혜": "보수", "18:문재인": "진보", "18:강지원": "기타", "18:김순자": "기타",
  "18:김소연": "기타", "18:박종선": "기타",
  "19:문재인": "진보", "19:홍준표": "보수", "19:안철수": "보수", "19:유승민": "보수",
  "19:심상정": "진보", "19:조원진": "보수", "19:김민찬": "기타", "19:김선동": "기타",
  "19:장성민": "기타", "19:윤홍식": "기타", "19:이경희": "기타", "19:이재오": "보수",
  "19:오영국": "기타",
  "20:윤석열": "보수", "20:이재명": "진보", "20:심상정": "진보", "20:허경영": "기타",
  "20:김재연": "진보", "20:조원진": "보수", "20:오준호": "기타", "20:김민찬": "기타",
  "20:이경희": "기타", "20:이백윤": "기타", "20:김경재": "기타", "20:옥은호": "기타",
  "21:이재명": "진보", "21:김문수": "보수", "21:이준석": "보수",
  "21:권영국": "진보", "21:송진호": "기타",
};
export const BLOCS = ["보수", "진보", "기타"] as const;

export class ToolError extends Error {
  code: string;
  message_ko: string;
  suggestions: string[];
  constructor(code: string, message_en: string, message_ko = "", suggestions: string[] = []) {
    super(message_en);
    this.code = code;
    this.message_ko = message_ko;
    this.suggestions = suggestions;
  }
}

const bq = new BigQuery({ projectId: PROJECT });
const MAX_BYTES = "1000000000"; // 1 GB scan cap, same as /api/ask

type Row = Record<string, unknown>;
const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const str = (v: unknown): string => String(v);

async function query(sql: string, params: Record<string, unknown> = {}): Promise<Row[]> {
  const types: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) types[k] = typeof v === "number" ? "INT64" : "STRING";
  try {
    // At runtime query() resolves to [rows, nextQuery, response] (job.js
    // getQueryResults callback); the v9 typings declare only two elements.
    const res = (await bq.query({ query: sql, params, types, maximumBytesBilled: MAX_BYTES })) as unknown[];
    const rows = res[0];
    const meta = (res[2] ?? {}) as { totalBytesProcessed?: string; cacheHit?: boolean };
    recordBigQuery(meta.totalBytesProcessed, meta.cacheHit);
    return (rows as Row[]) || [];
  } catch (e) {
    throw new ToolError("BIGQUERY_ERROR", `BigQuery query failed: ${e instanceof Error ? e.message : e}`, "BigQuery 조회에 실패했습니다.");
  }
}

function normSido(sido?: string | null): string | undefined {
  if (!sido) return undefined;
  return SD[sido] ?? sido;
}

export type Resolved = { key: string; published: string[]; mapping: string };

type MapRow = { district_key: string; sido: string; sigungu: string; mapping_type: string };

// Fallback when a sigungu name is not published as-is in this election, e.g.
// "부천시" in 2012/2025 (published as 부천시소사구/오정구/원미구), "화성시" in 2025
// (화성시갑/을), "청주" (청주시상당구 ... -> 청주시권). Rows come from district_map,
// matched either by the harmonized key "sido|term" or by published sigungu
// starting with the term. One distinct district_key -> resolved; several ->
// ambiguous; none -> null. Pure, so it is unit-tested without BigQuery.
// Suggestions for an unknown sigungu: only names that look like a misspelling
// of what was asked (one character off, or sharing the name's stem). A made-up
// name gets none, so the agent stops and asks instead of trying another district.
function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

const stem = (name: string) => name.replace(/\s+/g, "").replace(/(시|군|구)$/, "");

export function closeMatches(term: string, names: string[]): string[] {
  const t = term.replace(/\s+/g, "");
  const ts = stem(t);
  const exact = names.filter((n) => n.replace(/\s+/g, "") === t);
  if (exact.length) return [...new Set(exact)].sort();
  return [...new Set(names)].filter((n) => {
    const ns = stem(n);
    if (editDistance(t, n) <= 1) return true;
    return ts.length >= 2 && ns.length >= 2 && (ns.includes(ts) || ts.includes(ns));
  }).sort();
}

export function pickFallback(rows: MapRow[]): { resolved: Resolved } | { ambiguous: string[] } | null {
  if (!rows.length) return null;
  const keys = [...new Set(rows.map((r) => r.district_key))].sort();
  if (keys.length > 1) return { ambiguous: keys };
  const published = [...new Set(rows.map((r) => `${r.sido}|${r.sigungu}`))].sort();
  const mapping = rows.some((r) => r.mapping_type === "merged") ? "merged"
    : rows.some((r) => r.mapping_type === "rename") ? "rename"
    : published.length > 1 ? "merged" : "identical";
  return { resolved: { key: keys[0], published, mapping } };
}

async function fallbackRows(election: number, term: string, sido?: string): Promise<MapRow[]> {
  const sidoClause = sido ? "AND sido = @sido" : "";
  const params: Record<string, unknown> = { election, term };
  if (sido) params.sido = sido;
  const rows = await query(
    `SELECT DISTINCT district_key, sido, sigungu, mapping_type FROM ${MAP_TABLE}
     WHERE election = @election ${sidoClause}
       AND (district_key = CONCAT(sido, '|', @term) OR STARTS_WITH(sigungu, @term))`,
    params,
  );
  return rows.map((r) => ({ district_key: str(r.district_key), sido: str(r.sido), sigungu: str(r.sigungu), mapping_type: str(r.mapping_type) }));
}

function ambiguousError(term: string, keys: string[]): ToolError {
  return new ToolError("AMBIGUOUS_DISTRICT",
    `"${term}" matches ${keys.length} districts; specify the sido.`,
    `"${term}"에 해당하는 구역이 ${keys.length}개입니다. 시도를 함께 지정해 주세요.`,
    keys);
}

export async function resolveDistrict(
  election: number,
  opts: { district_key?: string; sido?: string; sigungu?: string },
): Promise<Resolved> {
  if (!(election in ELECTION_YEARS)) {
    throw new ToolError("INVALID_ELECTION", `Election must be one of 18, 19, 20, 21, got ${election}.`, "대선은 18, 19, 20, 21 중 하나여야 합니다.");
  }
  if (opts.district_key) {
    const rows = await query(
      `SELECT DISTINCT sido, sigungu, mapping_type FROM ${MAP_TABLE} WHERE election = @election AND district_key = @district_key`,
      { election, district_key: opts.district_key },
    );
    if (!rows.length) {
      // A near-miss key such as "충청북도|청주시" for "충청북도|청주시권": resolve it the
      // same way a sido + sigungu lookup would, else suggest close keys in that sido.
      const [rawSido, term] = opts.district_key.split("|");
      const sidoN = rawSido ? normSido(rawSido) : undefined;
      let sugg: string[] = [];
      if (sidoN && term) {
        const fb = pickFallback(await fallbackRows(election, term, sidoN));
        if (fb && "resolved" in fb) return fb.resolved;
        if (fb) throw ambiguousError(term, fb.ambiguous);
        const keys = await query(
          `SELECT DISTINCT district_key FROM ${MAP_TABLE} WHERE election = @election AND sido = @sido ORDER BY district_key`,
          { election, sido: sidoN },
        );
        const bySigungu = new Map(keys.map((r) => [str(r.district_key).split("|")[1] ?? "", str(r.district_key)]));
        sugg = closeMatches(term, [...bySigungu.keys()]).map((g) => bySigungu.get(g)!);
      }
      throw new ToolError("NOT_FOUND",
        `No district with key "${opts.district_key}" in election ${election}. Keys look like "경기도|부천시" (sido|sigungu of the mapped unit).`,
        `${election}대선에 "${opts.district_key}" 키의 구역이 없습니다. 키는 "경기도|부천시" 형식(시도|비교단위)입니다.`,
        sugg);
    }
    const published = [...new Set(rows.map((r) => `${str(r.sido)}|${str(r.sigungu)}`))].sort();
    const mapping = rows.some((r) => r.mapping_type === "merged") ? "merged"
      : rows.some((r) => r.mapping_type === "rename") ? "rename" : "identical";
    return { key: opts.district_key, published, mapping };
  }
  if (opts.sido && opts.sigungu) {
    const sidoN = normSido(opts.sido)!;
    const rows = await query(
      `SELECT district_key, mapping_type FROM ${MAP_TABLE} WHERE election = @election AND sido = @sido AND sigungu = @sigungu`,
      { election, sido: sidoN, sigungu: opts.sigungu },
    );
    if (!rows.length) {
      const fb = pickFallback(await fallbackRows(election, opts.sigungu, sidoN));
      if (fb && "resolved" in fb) return fb.resolved;
      if (fb) throw ambiguousError(opts.sigungu, fb.ambiguous);
      const sugg = await query(
        `SELECT DISTINCT sigungu FROM ${MAP_TABLE} WHERE election = @election AND sido = @sido ORDER BY sigungu`,
        { election, sido: sidoN },
      );
      throw new ToolError("NOT_FOUND",
        `No sigungu "${opts.sigungu}" in ${sidoN} for election ${election}.`,
        `${election}대선 ${sidoN}에 "${opts.sigungu}" 구역이 없습니다.`,
        closeMatches(opts.sigungu, sugg.map((r) => str(r.sigungu))));
    }
    return { key: str(rows[0].district_key), published: [`${sidoN}|${opts.sigungu}`], mapping: str(rows[0].mapping_type) };
  }
  if (opts.sigungu) {
    const rows = await query(
      `SELECT DISTINCT district_key, sido FROM ${MAP_TABLE} WHERE election = @election AND sigungu = @sigungu`,
      { election, sigungu: opts.sigungu },
    );
    if (!rows.length) {
      // A bare term that is also a sido short name (광주 = 광주광역시, not
      // 경기도 광주시) must not be prefix-resolved to a sigungu elsewhere.
      if (SD[opts.sigungu]) {
        // 세종 is both: its only district is 세종특별자치시|세종특별자치시.
        const self = pickFallback(await fallbackRows(election, SD[opts.sigungu], SD[opts.sigungu]));
        if (self && "resolved" in self) return self.resolved;
        throw new ToolError("AMBIGUOUS_DISTRICT",
          `"${opts.sigungu}" is a sido name (${SD[opts.sigungu]}); name one of its districts, or give the sido for a same-named sigungu.`,
          `"${opts.sigungu}"는 시도 이름(${SD[opts.sigungu]})이기도 합니다. 구·시·군을 지정하거나, 같은 이름의 시군구라면 시도를 함께 지정해 주세요.`,
          [SD[opts.sigungu]]);
      }
      const fb = pickFallback(await fallbackRows(election, opts.sigungu));
      if (fb && "resolved" in fb) return fb.resolved;
      if (fb) throw ambiguousError(opts.sigungu, fb.ambiguous);
      throw new ToolError("NOT_FOUND", `No sigungu named "${opts.sigungu}" in election ${election}.`, `${election}대선에 "${opts.sigungu}" 구역이 없습니다.`);
    }
    const keys = [...new Set(rows.map((r) => str(r.district_key)))].sort();
    if (keys.length > 1) throw ambiguousError(opts.sigungu, keys);
    return { key: keys[0], published: [`${str(rows[0].sido)}|${opts.sigungu}`], mapping: "identical" };
  }
  throw new ToolError("DISTRICT_REQUIRED", "Give district_key, or sido + sigungu, or sigungu.", "district_key, 또는 시도+시군구, 또는 시군구를 지정해 주세요.");
}

export type Candidate = { name: string; label: string; party: string | null; votes: number; share_pct: number };
export type Agg = {
  electorate: number; votes_cast: number; total_valid: number; invalid_votes: number; abstentions: number;
  unit_count: number; precinct_count: number; early_count: number; special_count: number;
  candidates: Candidate[]; checks: { shares_sum_pct: number; shares_sum_ok: boolean };
};

const UNITS_COLS = "election, district_key, sido, sigungu, eupmyeondong, precinct, source_row_number, unit_type, electorate, votes_cast, total_valid, invalid_votes, abstentions";

async function aggregate(election: number, key: string, precinct?: string): Promise<Agg | null> {
  const extra = precinct ? ` AND precinct = @precinct AND unit_type = 'precinct'` : "";
  const params: Record<string, unknown> = { election, district_key: key };
  if (precinct) params.precinct = precinct;
  const sql = `WITH units AS (
    SELECT DISTINCT ${UNITS_COLS} FROM ${TABLE}
    WHERE election = @election AND district_key = @district_key ${extra}
  ), totals AS (
    SELECT SUM(electorate) AS electorate, SUM(votes_cast) AS votes_cast,
      SUM(total_valid) AS total_valid, SUM(invalid_votes) AS invalid_votes,
      SUM(abstentions) AS abstentions, COUNT(*) AS unit_count,
      SUM(CASE WHEN unit_type = 'precinct' THEN 1 ELSE 0 END) AS precinct_count,
      SUM(CASE WHEN unit_type = 'early_vote' THEN 1 ELSE 0 END) AS early_count,
      SUM(CASE WHEN unit_type = 'special' THEN 1 ELSE 0 END) AS special_count
    FROM units
  ), cand AS (
    SELECT candidate_key, candidate_label_as_published, party, SUM(votes) AS votes
    FROM ${TABLE}
    WHERE election = @election AND district_key = @district_key ${extra}
    GROUP BY candidate_key, candidate_label_as_published, party
  )
  SELECT c.candidate_key, c.candidate_label_as_published, c.party, c.votes,
    t.electorate, t.votes_cast, t.total_valid, t.invalid_votes, t.abstentions,
    t.unit_count, t.precinct_count, t.early_count, t.special_count
  FROM cand c CROSS JOIN totals t ORDER BY c.votes DESC`;
  const rows = await query(sql, params);
  if (!rows.length) return null;
  const t = rows[0];
  const total_valid = num(t.total_valid);
  const cands: Candidate[] = rows.map((r) => ({
    name: str(r.candidate_key), label: str(r.candidate_label_as_published),
    party: r.party == null ? null : str(r.party), votes: num(r.votes),
    share_pct: total_valid ? Math.round((num(r.votes) / total_valid) * 100 * 1e4) / 1e4 : 0,
  }));
  const share_sum = cands.reduce((s, c) => s + c.share_pct, 0);
  const checks = { shares_sum_pct: Math.round(share_sum * 1e4) / 1e4, shares_sum_ok: Math.abs(share_sum - 100) < 0.05 };
  if (!checks.shares_sum_ok) {
    throw new ToolError("DATA_CHECK_FAILED",
      `Candidate shares sum to ${share_sum}%, not 100%. Data error; figure blocked.`,
      `후보 득표율 합이 ${share_sum}%로 100%가 아닙니다. 데이터 오류로 수치를 차단합니다.`);
  }
  return {
    electorate: num(t.electorate), votes_cast: num(t.votes_cast), total_valid,
    invalid_votes: num(t.invalid_votes), abstentions: num(t.abstentions),
    unit_count: num(t.unit_count), precinct_count: num(t.precinct_count),
    early_count: num(t.early_count), special_count: num(t.special_count),
    candidates: cands, checks,
  };
}

function round4(x: number): number { return Math.round(x * 1e4) / 1e4; }
export function citationsFor(elections: number[]) {
  return elections.map((e) => ({
    election: e, election_year: ELECTION_YEARS[e], citation_url: INDEX_URL[e],
    note: "Archive index page. Per-question tally-sheet images come from sheet_lookup (21st election, specific precincts only).",
  }));
}

// Per-request cap on tool executions across all loop iterations. The largest
// recipe ("top-N swing districts + their margins") needs 1 + N calls with
// top_n up to 10 by default; 16 leaves room for one retry after an error.
export const MAX_TOOL_CALLS = 16;

export function toolBudgetError(): ToolResult {
  return { ok: false, error: {
    code: "TOOL_BUDGET_EXCEEDED",
    message_en: `Tool-call limit (${MAX_TOOL_CALLS}) reached for this question. Answer with the figures already returned, or say what is missing.`,
    message_ko: `이 질문의 도구 호출 한도(${MAX_TOOL_CALLS}회)에 도달했습니다. 이미 받은 수치로 답하거나 부족한 부분을 밝히세요.`,
    suggestions: [] } };
}

export type ToolResult = { ok: true; tool: string; params: Record<string, unknown>; data: unknown; citations: unknown[] }
  | { ok: false; error: { code: string; message_en: string; message_ko: string; suggestions: string[] } };
function wrap(tool: string, params: Record<string, unknown>, data: unknown, elections: number[]): ToolResult {
  return { ok: true, tool, params, data, citations: citationsFor(elections) };
}
function err(e: ToolError): ToolResult {
  return { ok: false, error: { code: e.code, message_en: e.message, message_ko: e.message_ko, suggestions: e.suggestions } };
}

// Normalize election inputs: the model may pass a year (2012/2017/2022/2025)
// instead of the 18/19/20/21 code; the schema enum should prevent it, but be safe.
export function normElection(v: unknown): number {
  const n = num(v);
  const byYear: Record<number, number> = { 2012: 18, 2017: 19, 2022: 20, 2025: 21 };
  return byYear[n] ?? n;
}

export async function precinctLookup(args: { election: number; district_key?: string; sido?: string; sigungu?: string; precinct?: string }): Promise<ToolResult> {
  try {
    const election = normElection(args.election);
    const { key, published, mapping } = await resolveDistrict(election, args);
    const agg = await aggregate(election, key, args.precinct);
    if (!agg) {
      const sugg = await query(
        `SELECT DISTINCT precinct FROM ${TABLE} WHERE election = @election AND district_key = @district_key AND unit_type = 'precinct' ORDER BY precinct LIMIT 20`,
        { election, district_key: key },
      );
      throw new ToolError("PRECINCT_NOT_FOUND",
        `No precinct named "${args.precinct}" in district ${key} for election ${election}. Do NOT silently substitute the district aggregate; offer it only if the user accepts the level change.`,
        `${election}대선 ${key} 구역에 "${args.precinct}" 투표구가 없습니다. 구역 전체 수치로 슬쩍 바꾸지 말고, 사용자가 수준 변경을 받아들일 때만 제시하세요.`,
        sugg.map((r) => str(r.precinct)));
    }
    const level = args.precinct ? "precinct" : "district";
    return wrap("precinct_lookup", { election, district_key: key, precinct: args.precinct ?? null },
      { region: { district_key: key, published_sigungu: published, mapping_type: mapping, precinct: args.precinct ?? null },
        level, ...agg, turnout_pct: agg.electorate ? round4((agg.votes_cast / agg.electorate) * 100) : null }, [election]);
  } catch (e) { return err(e as ToolError); }
}

export async function turnout(args: { election: number; district_key?: string; sido?: string; sigungu?: string; precinct?: string }): Promise<ToolResult> {
  try {
    const election = normElection(args.election);
    if (!args.district_key && !args.sido && !args.sigungu) {
      const rows = await query(
        `WITH units AS (SELECT DISTINCT ${UNITS_COLS} FROM ${TABLE} WHERE election = @election)
         SELECT SUM(electorate) AS electorate, SUM(votes_cast) AS votes_cast, COUNT(*) AS unit_count FROM units`,
        { election },
      );
      const t = rows[0];
      const elect = num(t.electorate), cast = num(t.votes_cast);
      return wrap("turnout", { election },
        { region: { level: "national" }, level: "national", electorate: elect, votes_cast: cast,
          turnout_pct: elect ? round4((cast / elect) * 100) : null, unit_count: num(t.unit_count) }, [election]);
    }
    const { key, published, mapping } = await resolveDistrict(election, args);
    const agg = await aggregate(election, key, args.precinct);
    if (!agg) {
      throw new ToolError("PRECINCT_NOT_FOUND", `No precinct named "${args.precinct}" in district ${key}.`, `${key} 구역에 "${args.precinct}" 투표구가 없습니다.`);
    }
    const level = args.precinct ? "precinct" : "district";
    return wrap("turnout", { election, district_key: key, precinct: args.precinct ?? null },
      { region: { district_key: key, published_sigungu: published, mapping_type: mapping, precinct: args.precinct ?? null },
        level, electorate: agg.electorate, votes_cast: agg.votes_cast,
        turnout_pct: agg.electorate ? round4((agg.votes_cast / agg.electorate) * 100) : null,
        unit_count: agg.unit_count, precinct_count: agg.precinct_count,
        early_count: agg.early_count, special_count: agg.special_count }, [election]);
  } catch (e) { return err(e as ToolError); }
}

export async function margin(args: { election: number; district_key?: string; sido?: string; sigungu?: string; precinct?: string }): Promise<ToolResult> {
  try {
    const election = normElection(args.election);
    const { key, published, mapping } = await resolveDistrict(election, args);
    const agg = await aggregate(election, key, args.precinct);
    if (!agg) {
      throw new ToolError("PRECINCT_NOT_FOUND", `No precinct named "${args.precinct}" in district ${key}.`, `${key} 구역에 "${args.precinct}" 투표구가 없습니다.`);
    }
    if (agg.candidates.length < 2) {
      throw new ToolError("NO_CONTEST", "Fewer than two candidates; no margin computable.", "후보가 2명 미만이라 마진을 계산할 수 없습니다.");
    }
    const [w, r] = agg.candidates;
    const margin_votes = w.votes - r.votes;
    const margin_pp = round4(w.share_pct - r.share_pct);
    const level = args.precinct ? "precinct" : "district";
    return wrap("margin", { election, district_key: key, precinct: args.precinct ?? null },
      { region: { district_key: key, published_sigungu: published, mapping_type: mapping, precinct: args.precinct ?? null },
        level, winner: w, runner_up: r, margin_votes, margin_pp,
        total_valid: agg.total_valid,
        turnout_pct: agg.electorate ? round4((agg.votes_cast / agg.electorate) * 100) : null,
        electorate: agg.electorate, votes_cast: agg.votes_cast,
        checks: { ...agg.checks, margin_ok: margin_votes === w.votes - r.votes } }, [election]);
  } catch (e) { return err(e as ToolError); }
}

function blocShares(election: number, agg: Agg) {
  const out: Record<string, { votes: number; share_pct: number | null }> = {};
  for (const b of BLOCS) {
    const v = agg.candidates.filter((c) => BLOC_MAP[`${election}:${c.name}`] === b)
      .reduce((s, c) => s + c.votes, 0);
    out[b] = { votes: v, share_pct: agg.total_valid ? round4((v / agg.total_valid) * 100) : null };
  }
  return out;
}

export async function swingCalculation(args: {
  election_a: number; election_b: number; district_key?: string; sido?: string; sigungu?: string;
  candidate?: string; bloc?: string; scope_sido?: string; top_n?: number;
  direction?: string; include_absent?: boolean;
}): Promise<ToolResult> {
  try {
    const ea = normElection(args.election_a);
    const eb = normElection(args.election_b);
    if (!(ea in ELECTION_YEARS) || !(eb in ELECTION_YEARS)) {
      throw new ToolError("INVALID_ELECTION", "Elections must be in 18, 19, 20, 21.", "대선은 18, 19, 20, 21 중 하나여야 합니다.");
    }
    // District mode
    if (args.district_key || (args.sido && args.sigungu) || args.sigungu) {
      const { key, published, mapping } = await resolveDistrict(ea, args);
      const chk = await query(
        `SELECT COUNT(*) AS n FROM ${MAP_TABLE} WHERE election = @election AND district_key = @district_key`,
        { election: eb, district_key: key },
      );
      if (num(chk[0].n) === 0) {
        throw new ToolError("NO_MATCHING_DISTRICT_ACROSS_ELECTIONS",
          `District ${key} exists in election ${ea} but not ${eb}.`,
          `${key} 구역이 ${ea}대선에는 있으나 ${eb}대선에는 없습니다.`);
      }
      const aggA = (await aggregate(ea, key))!;
      const aggB = (await aggregate(eb, key))!;
      const byA = new Map(aggA.candidates.map((c) => [c.name, c]));
      const byB = new Map(aggB.candidates.map((c) => [c.name, c]));
      let rows = [...new Set([...byA.keys(), ...byB.keys()])].sort().map((name) => {
        const a = byA.get(name);
        const b = byB.get(name);
        const ranA = a !== undefined;
        const ranB = b !== undefined;
        // Guardrail fix 2026-10-27: absent side gets null share/swing (entry is not swing).
        const sa = ranA ? a!.share_pct : null;
        const sb = ranB ? b!.share_pct : null;
        return { candidate: name, party_a: a?.party ?? null, party_b: b?.party ?? null,
          votes_a: a?.votes ?? 0, votes_b: b?.votes ?? 0, share_a_pct: sa, share_b_pct: sb,
          swing_pp: ranA && ranB ? round4(sb! - sa!) : null, ran_in_a: ranA, ran_in_b: ranB };
      });
      rows.sort((x, y) => (y.swing_pp === null ? -Infinity : Math.abs(y.swing_pp)) - (x.swing_pp === null ? -Infinity : Math.abs(x.swing_pp)));
      const blA = blocShares(ea, aggA);
      const blB = blocShares(eb, aggB);
      const blocs: Record<string, unknown> = {};
      for (const b of BLOCS) {
        blocs[b] = { votes_a: blA[b].votes, share_a_pct: blA[b].share_pct,
          votes_b: blB[b].votes, share_b_pct: blB[b].share_pct,
          swing_pp: blA[b].share_pct !== null && blB[b].share_pct !== null ? round4(blB[b].share_pct! - blA[b].share_pct!) : null };
      }
      const wA = aggA.candidates[0];
      const wB = aggB.candidates[0];
      if (args.candidate) {
        rows = rows.filter((r) => r.candidate === args.candidate);
        if (!rows.length) {
          throw new ToolError("NOT_FOUND", `Candidate "${args.candidate}" ran in neither election.`, `"${args.candidate}" 후보는 두 대선 모두 출마하지 않았습니다.`);
        }
      }
      const data = {
        region: { district_key: key, published_sigungu: published, mapping_type: mapping },
        match_level: "district_key",
        match_note: "district_key is the harmonized unit (247 keys, identical in all four elections); precinct-level cross-election matching is not attempted in v1.",
        election_a: { election: ea, total_valid: aggA.total_valid,
          turnout_pct: aggA.electorate ? round4((aggA.votes_cast / aggA.electorate) * 100) : null, winner: wA },
        election_b: { election: eb, total_valid: aggB.total_valid,
          turnout_pct: aggB.electorate ? round4((aggB.votes_cast / aggB.electorate) * 100) : null, winner: wB },
        winner_share_swing_pp: wA.name === wB.name ? round4(wB.share_pct - wA.share_pct) : null,
        turnout_swing_pp: round4(
          (aggB.electorate ? (aggB.votes_cast / aggB.electorate) * 100 : 0) -
          (aggA.electorate ? (aggA.votes_cast / aggA.electorate) * 100 : 0)),
        blocs, candidates: rows,
      };
      return wrap("swing_calculation", { election_a: ea, election_b: eb, district_key: key }, data, [ea, eb]);
    }
    // Ranking mode
    if (args.candidate && args.bloc) {
      throw new ToolError("CANDIDATE_AND_BLOC", "Give candidate or bloc, not both.", "후보와 bloc 중 하나만 지정해 주세요.");
    }
    if (args.bloc && !(BLOCS as readonly string[]).includes(args.bloc)) {
      throw new ToolError("INVALID_BLOC", `Bloc must be one of ${BLOCS}, got "${args.bloc}".`, `bloc은 ${BLOCS} 중 하나여야 합니다.`);
    }
    if (!args.candidate && !args.bloc) {
      throw new ToolError("CANDIDATE_OR_DISTRICT_REQUIRED",
        "Give a district (district_key or sido+sigungu), a candidate, or a bloc for ranking.",
        "구역(district_key 또는 시도+시군구), 후보, 또는 bloc을 지정해 주세요.");
    }
    const topN = Math.max(1, Math.min(args.top_n ?? 10, 50));
    const direction = args.direction ?? "largest_absolute";
    const scopePrefix = args.scope_sido ? `${normSido(args.scope_sido)}|` : null;
    // Unit totals per district per election (DISTINCT units, same as the Python tools).
    const totRows = await query(
      `WITH units AS (SELECT DISTINCT ${UNITS_COLS} FROM ${TABLE} WHERE election IN (@ea, @eb))
       SELECT district_key, election, SUM(total_valid) AS tv FROM units GROUP BY district_key, election`,
      { ea, eb },
    );
    const tot = new Map<string, number>();
    for (const r of totRows) tot.set(`${str(r.district_key)}:${num(r.election)}`, num(r.tv));
    const candRows = await query(
      `SELECT election, district_key, candidate_key, SUM(votes) AS votes FROM ${TABLE}
       WHERE election IN (@ea, @eb) GROUP BY election, district_key, candidate_key`,
      { ea, eb },
    );
    const votes = new Map<string, number>();
    for (const r of candRows) votes.set(`${str(r.district_key)}:${num(r.election)}:${str(r.candidate_key)}`, num(r.votes));
    const districts = [...new Set(totRows.map((r) => str(r.district_key)))]
      .filter((dk) => !scopePrefix || dk.startsWith(scopePrefix)).sort();
    let note = "Ranked by district_key (harmonized unit); precinct-level cross-election matching is not attempted in v1.";
    let rowsOut: Record<string, unknown>[] = [];
    let extra: Record<string, unknown> = {};
    if (args.bloc) {
      // Bloc mode: sum member votes per district per election; a candidate absent
      // in an election contributes 0 to every bloc in that election.
      const agg = new Map<string, { va: number; vb: number; ta: number; tb: number }>();
      for (const dk of districts) {
        agg.set(dk, { va: 0, vb: 0, ta: tot.get(`${dk}:${ea}`) ?? 0, tb: tot.get(`${dk}:${eb}`) ?? 0 });
      }
      for (const r of candRows) {
        const dk = str(r.district_key);
        if (!agg.has(dk)) continue;
        const el = num(r.election);
        const cand = str(r.candidate_key);
        if (BLOC_MAP[`${el}:${cand}`] !== args.bloc) continue;
        const d = agg.get(dk)!;
        if (el === ea) d.va += num(r.votes);
        if (el === eb) d.vb += num(r.votes);
      }
      const list = [...agg.entries()].map(([dk, d]) => {
        const sa = d.ta ? (d.va / d.ta) * 100 : 0;
        const sb = d.tb ? (d.vb / d.tb) * 100 : 0;
        return { district_key: dk, votes_a: d.va, votes_b: d.vb,
          share_a_pct: round4(sa), share_b_pct: round4(sb), swing_pp: round4(sb - sa) };
      });
      list.sort((x, y) => direction === "largest_gain" ? y.swing_pp - x.swing_pp
        : direction === "largest_loss" ? x.swing_pp - y.swing_pp
        : Math.abs(y.swing_pp) - Math.abs(x.swing_pp));
      rowsOut = list.slice(0, topN);
      note += ` Bloc '${args.bloc}' aggregates its members in each election (see members_a/members_b).`;
      extra = { bloc: args.bloc,
        members_a: Object.keys(BLOC_MAP).filter((k) => k.startsWith(`${ea}:`) && BLOC_MAP[k] === args.bloc).map((k) => k.slice(3)).sort(),
        members_b: Object.keys(BLOC_MAP).filter((k) => k.startsWith(`${eb}:`) && BLOC_MAP[k] === args.bloc).map((k) => k.slice(3)).sort(),
        excluded_absent_count: 0 };
    } else {
      const cand = args.candidate!;
      type RRow = { district_key: string; votes_a: number; votes_b: number; share_a_pct: number;
        share_b_pct: number; swing_pp: number; absent_a: boolean; absent_b: boolean };
      const rows: RRow[] = [];
      for (const dk of districts) {
        const va = votes.get(`${dk}:${ea}:${cand}`);
        const vb = votes.get(`${dk}:${eb}:${cand}`);
        const ta = tot.get(`${dk}:${ea}`) ?? 0;
        const tb = tot.get(`${dk}:${eb}`) ?? 0;
        if (va === undefined && vb === undefined) continue;
        const sa = va === undefined ? 0 : (va / ta) * 100;
        const sb = vb === undefined ? 0 : (vb / tb) * 100;
        rows.push({ district_key: dk, votes_a: va ?? 0, votes_b: vb ?? 0,
          share_a_pct: round4(sa), share_b_pct: round4(sb),
          swing_pp: round4(sb - sa), absent_a: va === undefined, absent_b: vb === undefined });
      }
      if (!rows.length) {
        throw new ToolError("NOT_FOUND",
          `Candidate "${cand}" ran in neither election ${ea} nor ${eb}.`,
          `"${cand}" 후보는 ${ea}대선과 ${eb}대선 모두 출마하지 않았습니다.`);
      }
      for (const r of rows) {
        if (Math.abs(r.swing_pp - (r.share_b_pct - r.share_a_pct)) > 0.01) {
          throw new ToolError("DATA_CHECK_FAILED", "Swing arithmetic check failed.", "스윙 계산 검증에 실패했습니다.");
        }
      }
      const ranA = rows.some((r) => !r.absent_a);
      const ranB = rows.some((r) => !r.absent_b);
      let excluded = 0;
      let kept = rows;
      if (!args.include_absent) {
        excluded = rows.filter((r) => r.absent_a || r.absent_b).length;
        kept = rows.filter((r) => !r.absent_a && !r.absent_b);
      }
      if (!ranA || !ranB) {
        const missing = [ranA ? null : String(ea), ranB ? null : String(eb)].filter(Boolean);
        note += ` Candidate did not run in election(s) ${missing.join(", ")}; ${excluded} districts excluded as entry/exit, not swing.`;
      } else if (excluded) {
        note += ` ${excluded} districts where the candidate ran in only one election excluded.`;
      }
      kept.sort((x, y) => direction === "largest_gain" ? y.swing_pp - x.swing_pp
        : direction === "largest_loss" ? x.swing_pp - y.swing_pp
        : Math.abs(y.swing_pp) - Math.abs(x.swing_pp));
      rowsOut = kept.slice(0, topN).map((r) => ({
        district_key: r.district_key, votes_a: r.votes_a, votes_b: r.votes_b,
        share_a_pct: r.share_a_pct, share_b_pct: r.share_b_pct, swing_pp: r.swing_pp,
        absent_in_a: r.absent_a, absent_in_b: r.absent_b }));
      extra = { candidate: cand, ran_in_a: ranA, ran_in_b: ranB, excluded_absent_count: excluded };
    }
    // Attach published sigungu names (election_b) for display.
    const mapRows = await query(
      `SELECT district_key, sido, sigungu FROM ${MAP_TABLE} WHERE election = @election`, { election: eb },
    );
    const names = new Map<string, string[]>();
    for (const r of mapRows) {
      const k = str(r.district_key);
      if (!names.has(k)) names.set(k, []);
      names.get(k)!.push(`${str(r.sido)}|${str(r.sigungu)}`);
    }
    for (const r of rowsOut) (r as Record<string, unknown>).published_sigungu = names.get(str(r.district_key)) ?? [];
    return wrap("swing_calculation",
      { election_a: ea, election_b: eb, candidate: args.candidate ?? null, bloc: args.bloc ?? null,
        scope_sido: args.scope_sido ?? null, top_n: topN, direction, include_absent: !!args.include_absent },
      { match_level: "district_key", match_note: note, rows: rowsOut, ...extra }, [ea, eb]);
  } catch (e) { return err(e as ToolError); }
}

export const TOOLS: Record<string, (args: Record<string, unknown>) => Promise<ToolResult>> = {
  precinct_lookup: (a) => precinctLookup(a as never),
  turnout: (a) => turnout(a as never),
  margin: (a) => margin(a as never),
  swing_calculation: (a) => swingCalculation(a as never),
  sheet_lookup: (a) => sheetLookup(a as never),
};

// ---- Tally-sheet lookup (21st election only, v1) ----
// Manifest: sheet_index_21.json, built from the k21 archive digitization.csv
// (build script in the hackathon goal's hidden_files). Each row is one
// scanned sheet: (sido, sigungu, precinct) -> image_url + page_url, with the
// URL pattern verified against the bucket (per-district zero padding).
// Coverage (verified 2026-11-03): 16,387 sheets, 225 published districts.
// 28 published districts are not yet mapped (their digitization rows carry
// unrecoverable labels) — those return SHEET_NOT_FOUND honestly.
// 20th is excluded: its digitization precinct labels are internal codes
// (e.g. "중구-1"), not published precinct names, so no reliable join exists.
// 18th/19th have no per-precinct sheet index in this archive form.
type SheetRow = {
  election: number; sido: string; sigungu: string; precinct: string | null;
  image_url: string; page_url: string; page_id: string; status: string;
};
let sheetIndex: SheetRow[] | null = null;
function loadSheetIndex(): SheetRow[] {
  if (sheetIndex) return sheetIndex;
  try {
    const p = path.join(process.cwd(), "app/api/agent/lib/sheet_index_21.json");
    sheetIndex = JSON.parse(fs.readFileSync(p, "utf-8")) as SheetRow[];
  } catch {
    sheetIndex = [];
  }
  return sheetIndex;
}

export async function sheetLookup(args: { election: number; district_key?: string; sido?: string; sigungu?: string; precinct?: string }): Promise<ToolResult> {
  try {
    const election = normElection(args.election);
    if (election !== 21) {
      throw new ToolError("SHEET_NOT_AVAILABLE",
        election === 20
          ? "Tally-sheet lookup covers the 21st election only in v1: the 20th digitization labels do not match published precinct names, so no reliable sheet join exists yet."
          : "Tally-sheet lookup covers the 21st election only in v1: no per-precinct sheet index exists for this election in this archive form.",
        election === 20
          ? "개표상황표 조회는 v1에서 21대에만 됩니다. 20대 디지털화 표기가 공개 투표구명과 달라 믿을 만한 연결이 아직 없습니다."
          : "개표상황표 조회는 v1에서 21대에만 됩니다. 이 선거에는 투표구별 상황표 색인이 아직 없습니다.");
    }
    const { key, published, mapping } = await resolveDistrict(election, args);
    const index = loadSheetIndex();
    if (!index.length) {
      throw new ToolError("SHEET_INDEX_UNAVAILABLE",
        "The tally-sheet index could not be loaded.",
        "개표상황표 색인을 불러올 수 없습니다.");
    }
    const publishedPairs = published.map((p) => {
      const [sido, sigungu] = p.split("|");
      return { sido, sigungu };
    });
    const inScope = (r: SheetRow) =>
      publishedPairs.some((pp) => pp.sido === r.sido && pp.sigungu === r.sigungu);
    const toSheet = (r: SheetRow) => ({
      precinct: r.precinct, image_url: r.image_url, page_url: r.page_url,
      page_id: r.page_id, status: r.status,
    });
    if (args.precinct) {
      const matches = index.filter((r) => inScope(r) && r.precinct === args.precinct);
      if (!matches.length) {
        const sugg = [...new Set(index.filter(inScope).map((r) => r.precinct).filter((x): x is string => !!x))].sort().slice(0, 20);
        throw new ToolError("PRECINCT_NOT_FOUND",
          `No tally sheet for precinct "${args.precinct}" in district ${key} for the 21st election. Do NOT substitute another precinct's sheet.`,
          `21대 ${key} 구역에 "${args.precinct}" 투표구의 상황표가 없습니다. 다른 투표구 상황표로 슬쩍 바꾸지 마세요.`,
          sugg);
      }
      return wrap("sheet_lookup", { election, district_key: key, precinct: args.precinct },
        { region: { district_key: key, published_sigungu: published, mapping_type: mapping, precinct: args.precinct },
          level: "precinct", sheet_count: matches.length, sheets: matches.map(toSheet),
          note: matches.length > 1
            ? "This precinct has more than one sheet; all are shown."
            : "The sheet image is the original scan for this precinct." }, [election]);
    }
    const districtSheets = index.filter(inScope)
      .sort((a, b) => (a.sigungu === b.sigungu ? a.page_id.localeCompare(b.page_id) : a.sigungu.localeCompare(b.sigungu)));
    if (!districtSheets.length) {
      throw new ToolError("SHEET_NOT_FOUND",
        `No indexed tally sheets for district ${key} in the 21st election. The district's figures still come from the other tools; only the sheet image is unavailable (this district's digitization rows are not yet mapped to published precinct names).`,
        `21대 ${key} 구역의 색인된 상황표가 없습니다. 수치는 다른 도구로 계속 답할 수 있고, 상황표 이미지만 아직 연결되지 않았습니다.`);
    }
    const samples = districtSheets.slice(0, 3).map(toSheet);
    return wrap("sheet_lookup", { election, district_key: key, precinct: null },
      { region: { district_key: key, published_sigungu: published, mapping_type: mapping },
        level: "district", sheet_count: districtSheets.length, sample_count: samples.length,
        sheets: samples,
        note: `District aggregate: these ${samples.length} are sample sheets from this district (${districtSheets.length} indexed), not the single sheet behind any one figure. Ask for a specific precinct to get its sheet.` }, [election]);
  } catch (e) { return err(e as ToolError); }
}
