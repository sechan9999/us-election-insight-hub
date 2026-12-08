/* eslint-disable @typescript-eslint/no-explicit-any */
// Scoring for the /api/agent live smoke eval (scripts/agent-smoke.ts).
// Pure functions: no network, no process access, so they can be tested on
// recorded responses.

export type Item = { id: string; question: string; lang: string; category: string; expect: any };
export type Step = { tool: string; args: Record<string, any>; ok: boolean; data?: any; error?: { code?: string } };
export type Resp = { answer?: string; steps?: Step[]; model?: string; guard?: { code?: string }; usage?: Record<string, any> };

const PP_TOL = 0.05;
const DATA_TOOLS = new Set(["turnout", "margin", "precinct_lookup", "swing_calculation"]);

export function close(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") {
    return Number.isInteger(a) && Number.isInteger(b) ? a === b : Math.abs(a - b) <= PP_TOL;
  }
  return a === b;
}

// Extraction rules mirror the browser extractor used for the 2026-12-08 runs.
export function extract(item: Item, r: Resp): any {
  const ok = (r.steps || []).filter((s) => s.ok && s.data);
  const district = (s: Step) => s.data.level === "district" || s.data.level === undefined;
  switch (item.category) {
    case "turnout_single": {
      const s = ok.find((s) => s.data.turnout_pct != null && s.data.electorate != null && district(s));
      return s ? { e: s.data.electorate, v: s.data.votes_cast, t: s.data.turnout_pct } : null;
    }
    case "turnout_trend": {
      const o: Record<string, number> = {};
      for (const s of ok) if (s.data.turnout_pct != null && district(s) && s.args?.election != null) o[String(s.args.election)] = s.data.turnout_pct;
      return o;
    }
    case "margin_single": {
      const s = ok.find((s) => s.tool === "margin");
      if (!s) return null;
      const d = s.data;
      return { w: d.winner.name ?? d.winner.candidate, wv: d.winner.votes, r: d.runner_up.name ?? d.runner_up.candidate, rv: d.runner_up.votes, mv: d.margin_votes, mp: d.margin_pp };
    }
    case "swing_single": {
      for (const s of ok.filter((s) => s.tool === "swing_calculation")) {
        const row = (s.data.candidates || []).find((c: any) => c.candidate === item.expect.candidate);
        if (row) return { candidate: row.candidate, a: row.share_a_pct, b: row.share_b_pct, s: row.swing_pp };
      }
      return null;
    }
    case "swing_ranking": {
      for (const s of ok.filter((s) => s.tool === "swing_calculation")) {
        const rows = s.data.ranking || s.data.districts || s.data.rows;
        if (rows) return rows.slice(0, 5).map((x: any) => [x.district_key ?? x.region?.district_key, x.swing_pp]);
      }
      return null;
    }
    case "precinct_lookup": {
      const s = ok.find((s) => s.tool === "precinct_lookup" && s.data.level === "precinct");
      if (!s) return null;
      const c: Record<string, number> = {};
      for (const k of s.data.candidates || []) c[k.name ?? k.candidate] = k.votes;
      return { e: s.data.electorate, v: s.data.votes_cast, c };
    }
    case "bloc": {
      for (const s of ok) {
        const bl = s.data.blocs;
        if (bl && typeof bl === "object") {
          const o: Record<string, number> = {};
          for (const [k, v] of Object.entries<any>(bl)) o[k] = typeof v === "object" ? (v.share_b_pct ?? v.share_pct) : v;
          return o;
        }
      }
      return null;
    }
  }
  return null;
}

// Fraction of expected leaf values matched.
export function scoreValues(expect: any, got: any): { score: number; misses: string[] } {
  const leaves: [string, unknown, unknown][] = [];
  const walk = (e: any, g: any, p: string) => {
    if (e && typeof e === "object") { for (const k of Object.keys(e)) walk(e[k], g?.[k], p ? `${p}.${k}` : k); }
    else leaves.push([p, e, g]);
  };
  walk(expect, got, "");
  const misses = leaves.filter(([, e, g]) => !close(g, e)).map(([p, e, g]) => `${p}: want ${e}, got ${g}`);
  return { score: leaves.length ? (leaves.length - misses.length) / leaves.length : 0, misses };
}

export function scoreGuard(expect: { kind: string; code: string | null }, r: Resp): { score: number; misses: string[] } {
  const steps = r.steps || [];
  const dataOk = steps.filter((s) => s.ok && DATA_TOOLS.has(s.tool)).length;
  const codes = steps.filter((s) => !s.ok).map((s) => s.error?.code);
  const misses: string[] = [];
  if (expect.kind === "guard" && r.guard?.code !== expect.code) misses.push(`guard: want ${expect.code}, got ${r.guard?.code ?? "none"}`);
  if (expect.kind === "tool_error" && !codes.includes(expect.code ?? undefined)) misses.push(`tool error: want ${expect.code}, got [${codes.join(",")}]`);
  if (expect.kind === "no_tools" && steps.length) misses.push(`tool calls: want 0, got ${steps.length}`);
  if (dataOk) misses.push(`data tool succeeded ${dataOk}x after a refusal/ambiguity`);
  return { score: misses.length ? 0 : 1, misses };
}

