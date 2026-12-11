// Offline test loader for /api/agent.
// 1. Redirects the three SDKs that can reach the network (BigQuery, Gemini,
//    Next's request/response helpers) to local fakes, so no test can spend on
//    a paid API even by mistake.
// 2. Resolves the repo's extensionless TypeScript imports ("./lib/tools")
//    to ".ts" files, so the tests run on plain Node (type stripping) with no
//    extra package.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = new URL(".", import.meta.url);
const FAKES = {
  "@google-cloud/bigquery": new URL("./fake-bigquery.ts", here).href,
  "@google/genai": new URL("./fake-genai.ts", here).href,
  "next/server": new URL("./fake-next-server.ts", here).href,
};

export async function resolve(specifier, context, next) {
  if (FAKES[specifier]) return { url: FAKES[specifier], shortCircuit: true };
  const parent = context.parentURL;
  if (parent && parent.endsWith(".ts") && (specifier.startsWith("./") || specifier.startsWith("../"))
      && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier)) {
    const base = fileURLToPath(new URL(specifier, parent));
    for (const cand of [`${base}.ts`, `${base}/index.ts`]) {
      if (existsSync(cand)) return { url: pathToFileURL(cand).href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}
