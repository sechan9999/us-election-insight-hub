// Per-request usage accounting for /api/agent.
// One AsyncLocalStorage context per request, so the model loops and the
// BigQuery helper in tools.ts can record usage without changing any tool
// signature.
//
// Token semantics follow the Responses API usage object:
//   input_tokens  includes input_tokens_details.cached_tokens
//   output_tokens includes output_tokens_details.reasoning_tokens
// Cost = (input - cached) * in + cached * cached_in + output * out.
//
// Prices (USD per 1M tokens) come from env vars. muse-spark-1.3 has defaults:
// Meta Model API list price $1.25 in / $0.15 cached in / $4.25 out, confirmed
// by the owner on 2026-12-07. Gemini and BigQuery have no defaults: when their
// price is unset and they were used, the affected cost field is null.

import { AsyncLocalStorage } from "node:async_hooks";

export type ModelTokens = {
  calls: number;
  input_tokens: number;
  cached_input_tokens: number;
  output_tokens: number;
  reasoning_tokens: number;
};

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

export type TokenCounts = { input?: unknown; cached?: unknown; output?: unknown; reasoning?: unknown };

export function recordModel(model: string, t: TokenCounts): void {
  const u = current();
  if (!u) return;
  const m = (u.models[model] ??= { calls: 0, input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_tokens: 0 });
  m.calls += 1;
  m.input_tokens += Number(t.input) || 0;
  m.cached_input_tokens += Number(t.cached) || 0;
  m.output_tokens += Number(t.output) || 0;
  m.reasoning_tokens += Number(t.reasoning) || 0;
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

type Price = { inP: number; cachedP: number; outP: number };

const META_DEFAULT: Price = { inP: 1.25, cachedP: 0.15, outP: 4.25 };

function envNum(name: string): number | undefined {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

// "muse-spark-*" -> META_PRICE_*, "gemini*" -> GEMINI_PRICE_*.
function priceFor(model: string): Price | null {
  const isGemini = model.startsWith("gemini");
  const prefix = isGemini ? "GEMINI" : "META";
  const fallback = isGemini ? undefined : META_DEFAULT;
  const inP = envNum(`${prefix}_PRICE_IN_PER_M`) ?? fallback?.inP;
  const outP = envNum(`${prefix}_PRICE_OUT_PER_M`) ?? fallback?.outP;
  if (inP === undefined || outP === undefined) return null;
  // Without a cached price, cached tokens are billed at the full input price.
  const cachedP = envNum(`${prefix}_PRICE_CACHED_IN_PER_M`) ?? fallback?.cachedP ?? inP;
  return { inP, cachedP, outP };
}

const TIB = 1024 ** 4;

export function costUsd(u: Usage): { llm: number | null; bigquery: number | null; total: number | null } {
  let llm: number | null = 0;
  for (const [model, t] of Object.entries(u.models)) {
    const p = priceFor(model);
    if (!p) { llm = null; break; }
    const uncached = Math.max(0, t.input_tokens - t.cached_input_tokens);
    llm += (uncached * p.inP + t.cached_input_tokens * p.cachedP + t.output_tokens * p.outP) / 1e6;
  }
  const bqPrice = envNum("BQ_PRICE_PER_TIB");
  // No BigQuery bytes means no BigQuery cost, priced or not.
  const bigquery = u.bq_bytes_processed === 0 ? 0 : bqPrice === undefined ? null : (u.bq_bytes_processed / TIB) * bqPrice;
  const total = llm === null || bigquery === null ? null : llm + bigquery;
  const r = (x: number | null) => (x === null ? null : Math.round(x * 1e6) / 1e6);
  return { llm: r(llm), bigquery: r(bigquery), total: r(total) };
}
