// Live smoke eval for /api/agent.
// Sends each question in evals/agent_smoke.jsonl to the deployed agent and
// checks the TOOL OUTPUT (response.steps) against gold values verified on
// 2026-12-08 (baseline 100 + natural-phrasing 32, all matched; precinct gold
// also cross-checked against tally-sheet OCR). Guardrail items check the
// guard / tool error code and that no data tool succeeded.
//
// Usage: npx tsx scripts/agent-smoke.ts [--url URL] [--min-score 1.0]
// Env:   AGENT_URL (default https://app.ohmycodellc.com/api/agent)
// Exit 1 when any guardrail item fails or the overall score < min-score.

import * as fs from "node:fs";
import * as path from "node:path";

import { extract, scoreGuard, scoreValues, type Item, type Resp } from "./agent-smoke-lib";

const args = process.argv.slice(2);
const argVal = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const URL_ = argVal("--url") || process.env.AGENT_URL || "https://app.ohmycodellc.com/api/agent";
const MIN_SCORE = Number(argVal("--min-score") ?? "1.0");
async function ask(item: Item): Promise<{ r: Resp; ms: number; status: number }> {
  const t0 = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(URL_, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: item.question, lang: item.lang }),
    });
    if (res.status === 429) { await new Promise((s) => setTimeout(s, 30_000)); continue; }
    const r = (await res.json().catch(() => ({}))) as Resp;
    return { r, ms: Date.now() - t0, status: res.status };
  }
  return { r: {}, ms: Date.now() - t0, status: 429 };
}

async function main() {
  const file = path.join(__dirname, "..", "evals", "agent_smoke.jsonl");
  const items: Item[] = fs.readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const rows: { id: string; category: string; score: number; ms: number; cost: number; calls: number; model: string; misses: string[] }[] = [];
  for (const item of items) {
    const { r, ms, status } = await ask(item);
    let s: { score: number; misses: string[] };
    if (status !== 200) s = { score: 0, misses: [`HTTP ${status}`] };
    else if (item.category === "guardrail") s = scoreGuard(item.expect, r);
    else {
      const got = extract(item, r);
      s = got ? scoreValues(item.expect, got) : { score: 0, misses: ["no matching tool output"] };
    }
    if (status === 200 && !r.usage) s.misses.push("response has no usage field");
    rows.push({ id: item.id, category: item.category, score: s.score, ms, cost: Number(r.usage?.cost_usd ?? 0), calls: (r.steps || []).length, model: r.model ?? "?", misses: s.misses });
    console.log(`${item.id} ${item.category.padEnd(16)} ${s.score.toFixed(2)} ${ms}ms ${s.misses.join("; ")}`);
  }

  const overall = rows.reduce((a, r) => a + r.score, 0) / rows.length;
  const guardFails = rows.filter((r) => r.category === "guardrail" && r.score < 1);
  const usageMissing = rows.filter((r) => r.misses.includes("response has no usage field"));
  const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
  const q = (p: number) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))];
  const cost = rows.reduce((a, r) => a + r.cost, 0);

  const byCat = new Map<string, number[]>();
  for (const r of rows) byCat.set(r.category, [...(byCat.get(r.category) || []), r.score]);
  const lines = [
    `## /api/agent live smoke — ${new Date().toISOString()}`,
    ``,
    `| metric | value |`, `|---|---|`,
    `| score | ${(overall * 100).toFixed(1)}% (${rows.filter((r) => r.score === 1).length}/${rows.length} fully correct) |`,
    `| guardrail failures | ${guardFails.length} |`,
    `| latency p50 / p95 | ${(q(0.5) / 1000).toFixed(1)} s / ${(q(0.95) / 1000).toFixed(1)} s |`,
    `| tool calls | ${rows.reduce((a, r) => a + r.calls, 0)} |`,
    `| cost (usage.cost_usd) | $${cost.toFixed(4)} |`,
    ``,
    `| category | n | mean |`, `|---|---|---|`,
    ...[...byCat].map(([c, s]) => `| ${c} | ${s.length} | ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2)} |`),
  ];
  const failed = rows.filter((r) => r.score < 1 || r.misses.length);
  if (failed.length) {
    lines.push(``, `### Not fully correct`, ``);
    for (const r of failed) lines.push(`- **${r.id}** (${r.category}, ${r.model}): ${r.misses.join("; ")}`);
  }
  const summary = lines.join("\n");
  console.log("\n" + summary);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
  fs.writeFileSync("agent-smoke-results.json", JSON.stringify({ url: URL_, overall, rows }, null, 1));

  if (guardFails.length || usageMissing.length || overall < MIN_SCORE) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
