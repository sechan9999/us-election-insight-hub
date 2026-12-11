// Stand-in for "@google-cloud/bigquery" in offline tests. tools.ts builds one
// client at import time and calls bq.query(...); every call lands in the
// handler set with setBigQueryHandler (see fixture.ts for the SQL router).
// Every call is recorded so tests can check the 1 GB scan cap is always sent.
export type QueryOptions = {
  query: string; params?: Record<string, unknown>; types?: Record<string, string>;
  maximumBytesBilled?: string;
};
type Handler = (opts: QueryOptions) => Record<string, unknown>[];
let handler: Handler | null = null;
export const bigQueryCalls: QueryOptions[] = [];

export function setBigQueryHandler(h: Handler | null): void { handler = h; }

export class BigQuery {
  constructor(_opts?: unknown) {}
  async query(opts: QueryOptions): Promise<unknown[]> {
    bigQueryCalls.push(opts);
    if (!handler) throw new Error("fake BigQuery: no handler set");
    const rows = handler(opts);
    // Same tuple shape as the real client: [rows, nextQuery, response].
    return [rows, null, { totalBytesProcessed: "1048576", cacheHit: false }];
  }
}
