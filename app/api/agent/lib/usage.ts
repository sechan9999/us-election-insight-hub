// Per-request usage accounting for /api/agent.
// One AsyncLocalStorage context per request, so the model loops and the
// BigQuery helper in tools.ts can record usage without changing any tool
// signature. Prices come from env vars only: when a price is unset, cost_usd
// is null rather than a guess.

import { AsyncLocalStorage } from "node:async_hooks";

export type ModelTokens = { calls: number; input_tokens: number; output_tokens: number };

export type Usage = {
  models: Record<string, ModelTokens>;
  tool_calls: number;
  tool_errors: number;
  bq_queries: number;
  bq_cache_hits: number;
  bq_bytes_processed: number;
};

const store = new AsyncLocalStorage<Usage>();

export function newUsage(): Usage {
  return { models: {}, tool_calls: 0, tool_errors: 0, bq_queries: 0, bq_cache_hits: 0, bq_bytes_processed: 0 };
}

export function withUsage<T>(usage: Usage, fn: () => Promise<T>): Promise<T> {
  return store.run(usage, fn);
}

function current(): Usage | undefined {
  return store.getStore();
}

export function recordModel(model: string, inputTokens: unknown, outputTokens: unknown): void {
  const u = current();
  if (!u) return;
  const m = (u.models[model] ??= { calls: 0, input_tokens: 0, output_tokens: 0 });
  m.calls += 1;
  m.input_tokens += Number(inputTokens) || 0;
  m.output_tokens += Number(outputTokens) || 0;
}

export function recordTool(ok: boolean): void {
  const u = current();
  if (!u) return;
  u.tool_calls += 1;
  if (!ok) u.tool_errors += 1;
}

export function recordBigQuery(bytesProcessed: unknown, cacheHit: unknown): void {
  const u = current();
  if (!u) return;
  u.bq_queries += 1;
  if (cacheHit === true) u.bq_cache_hits += 1;
  else u.bq_bytes_processed += Number(bytesProcessed) || 0;
}

// Price env vars, USD per 1M tokens (models) and per TiB (BigQuery on-demand).
// Model keys: "muse-spark-1.3" -> META_PRICE_*, anything starting with
// "gemini" -> GEMINI_PRICE_*.
function priceFor(model: string): { inP: number; outP: number } | null {
  const prefix = model.startsWith("gemini") ? "GEMINI" : "META";
  const inP = Number(process.env[`${prefix}_PRICE_IN_PER_M`]);
  const outP = Number(process.env[`${prefix}_PRICE_OUT_PER_M`]);
  if (!Number.isFinite(inP) || !Number.isFinite(outP) || !process.env[`${prefix}_PRICE_IN_PER_M`]) return null;
  return { inP, outP };
}

const TIB = 1024 ** 4;

export function costUsd(u: Usage): { llm: number | null; bigquery: number | null; total: number | null } {
  let llm: number | null = 0;
  for (const [model, t] of Object.entries(u.models)) {
    const p = priceFor(model);
    if (!p) { llm = null; break; }
    llm += (t.input_tokens * p.inP + t.output_tokens * p.outP) / 1e6;
  }
  const bqPrice = Number(process.env.BQ_PRICE_PER_TIB);
  const bigquery = process.env.BQ_PRICE_PER_TIB && Number.isFinite(bqPrice) ? (u.bq_bytes_processed / TIB) * bqPrice : null;
  const total = llm === null || bigquery === null ? null : llm + bigquery;
  const r = (x: number | null) => (x === null ? null : Math.round(x * 1e6) / 1e6);
  return { llm: r(llm), bigquery: r(bigquery), total: r(total) };
}
