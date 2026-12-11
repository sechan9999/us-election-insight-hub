# Offline tests for /api/agent

`npm run test:agent:offline` runs these on plain Node (22.18 or later, which
strips TypeScript types natively). They make no network call and cost nothing.

| file | what it pins |
|---|---|
| `tools.offline.test.ts` | tool semantics on a small made-up fixture: unit-type sums, PRECINCT_NOT_FOUND with no substitution, AMBIGUOUS_DISTRICT (중구, bare 광주), merged 부천시, null swing for an absent candidate, ranking exclusions, 3 blocs, DATA_CHECK_FAILED, sheet_lookup on the real manifest, the 1 GB scan cap on every query, and a scorer contract (the live scorer reads the fields the tools really return) |
| `route.offline.test.ts` | the route with a scripted Meta API and Gemini: 503/400/429, both guards with zero model calls, request body (model, temperature 0, 5 tools, language block), usage and cost fields and the log line (no question text), tool errors stay on Meta, UNKNOWN_TOOL, the 16-call tool budget, the 5-call loop cap, Gemini fallback labelling, 502 when both fail |
| `eval-set.offline.test.ts` | `evals/agent_eval_full.jsonl` is well formed and its smoke tier equals `evals/agent_smoke.jsonl`; the scope guard refuses exactly the guard items and lets every other eval question through; the new plan and answer-text checks score good and bad answers correctly |

## How the fakes work

- `support/loader.mjs` redirects `@google-cloud/bigquery`, `@google/genai`
  and `next/server` to the fakes in `support/`, so no test can reach a paid
  API even by mistake, and resolves the repo's extensionless imports.
- `support/fixture.ts` answers each SQL shape `tools.ts` sends from a small
  synthetic table. An unknown SQL shape throws, so a SQL change in
  `tools.ts` fails a test instead of passing silently. The fake computes
  results itself, so it checks the shape of the SQL and its unit-type
  literals, not every detail of its logic; the live smoke covers the rest.
- `support/fake-meta.ts` replaces `fetch` for `api.meta.ai` with scripted
  turns and records each request body. Any other fetch throws.

The fixture numbers are made up. Real gold values are in `evals/` and are
checked only by the live eval (`npm run smoke:agent`).
