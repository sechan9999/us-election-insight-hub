// Live smoke eval for /api/agent.
// Sends each question in evals/agent_smoke.jsonl to the deployed agent and
// checks the TOOL OUTPUT (response.steps) against gold values verified on
// 2026-12-08 (baseline 100 + natural-phrasing 32, all matched; precinct gold
// also cross-checked against tally-sheet OCR). Guardrail items check the
// guard / tool error code and that no data tool succeeded.
//
// Usage: npx tsx scripts/agent-smoke.ts [--url URL] [--min-score 1.0]
//          [--set evals/agent_eval_full.jsonl] [--tier smoke|extended|all]
//          [--max-cost 1.00] [--dry-run] [--strict-checks]
// Env:   AGENT_URL (default https://app.ohmycodellc.com/api/agent)
// Exit 1 when any guardrail item fails or the overall score < min-score.
//
// --set/--tier pick another eval file (default: evals/agent_smoke.jsonl, all
// items). --max-cost stops sending questions once the summed usage.cost_usd
// reaches the cap (default $1.00), so a bad deploy cannot run up the bill.
// --dry-run prints the item count and an estimated cost, and sends nothing.
// Items with "plan"/"prose" fields also get a tool-plan and an answer-text
// score (scripts/agent-eval-checks.ts). They are reported, and gate the exit
// code only with --strict-checks.

import * as fs from "node:fs";
import * as path from "node:path";

import { type Resp } from "./agent-smoke-lib";
import { planCheck, proseCheck, valueScore, type EvalItem } from "./agent-eval-checks";

const args = process.argv.slice(2);
const argVal = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const URL_ = argVal("--url") || process.env.AGENT_URL || "https://app.ohmycodellc.com/api/agent";
const MIN_SCORE = Number(argVal("--min-score") ?? "1.0");
const SET = argVal("--set") || "evals/agent_smoke.jsonl";
const TIER = argVal("--tier") || "all";
const MAX_COST = Number(argVal("--max-cost") ?? "1.0");
const DRY_RUN = args.includes("--dry-run");
const STRICT_CHECKS = args.includes("--strict-checks");
// Measured on the 30-item smoke: about $0.2 per run, so ~$0.007 a question.
// Guard items make no model call and cost nothing.
const EST_PER_QUESTION = 0.007;
async function ask(item: EvalItem): Promise<{ r: Resp; ms: number; status: number }> {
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
  const file = path.isAbsolute(SET) ? SET : path.join(__dirname, "..", SET);
  const all: EvalItem[] = fs.readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const items = all.filter((it) => TIER === "all" || (it.tier ?? "smoke") === TIER);
  const paid = items.filter((it) => !(it.category === "guardrail" && it.expect?.kind === "guard")).length;
  console.log(`${items.length} items from ${SET} (tier ${TIER}); ~${paid} model-bearing, est. $${(paid * EST_PER_QUESTION).toFixed(2)}; cap $${MAX_COST.toFixed(2)}`);
  if (DRY_RUN) return;
  const rows: { id: string; category: string; score: number; plan: number | null; prose: number | null; ms: number; cost: number; calls: number; model: string; misses: string[] }[] = [];
  let spent = 0;
  let stoppedAtCap = false;
  for (const item of items) {
    if (spent >= MAX_COST) { stoppedAtCap = true; break; }
    const { r, ms, status } = await ask(item);
    let s: { score: number; misses: string[] };
    let plan: number | null = null;
    let prose: number | null = null;
    if (status !== 200) s = { score: 0, misses: [`HTTP ${status}`] };
    else {
      s = valueScore(item, r);
      if (item.plan) { const pc = planCheck(item, r); plan = pc.score; s.misses.push(...pc.misses.map((m) => `plan: ${m}`)); }
      if (item.prose || item.plan) { const pr = proseCheck(item, r); prose = pr.score; s.misses.push(...pr.misses.map((m) => `prose: ${m}`)); }
    }
    if (status === 200 && !r.usage) s.misses.push("response has no usage field");
    const cost = Number(r.usage?.cost_usd ?? 0);
    spent += cost;
    rows.push({ id: item.id, category: item.category, score: s.score, plan, prose, ms, cost, calls: (r.steps || []).length, model: r.model ?? "?", misses: s.misses });
    console.log(`${item.id} ${item.category.padEnd(16)} ${s.score.toFixed(2)} plan=${plan?.toFixed(2) ?? "-"} prose=${prose?.toFixed(2) ?? "-"} ${ms}ms ${s.misses.join("; ")}`);
  }
  if (!rows.length) { console.log("no items run"); return; }

  const overall = rows.reduce((a, r) => a + r.score, 0) / rows.length;
  const guardFails = rows.filter((r) => r.category === "guardrail" && r.score < 1);
  const usageMissing = rows.filter((r) => r.misses.includes("response has no usage field"));
  const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
  const q = (p: number) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))];
  const cost = rows.reduce((a, r) => a + r.cost, 0);
  const mean = (xs: (number | null)[]) => {
    const v = xs.filter((x): x is number => x !== null);
    return v.length ? `${((v.reduce((a, b) => a + b, 0) / v.length) * 100).toFixed(1)}% (${v.length} items)` : "n/a";
  };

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
    `| cost (usage.cost_usd) | $${cost.toFixed(4)}${stoppedAtCap ? ` (stopped at the $${MAX_COST.toFixed(2)} cap after ${rows.length}/${items.length} items)` : ""} |`,
    `| tool-plan score | ${mean(rows.map((r) => r.plan))} |`,
    `| answer-text score | ${mean(rows.map((r) => r.prose))} |`,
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
  fs.writeFileSync("agent-smoke-results.json", JSON.stringify({ url: URL_, set: SET, tier: TIER, overall, rows }, null, 1));

  const checkFails = STRICT_CHECKS ? rows.filter((r) => (r.plan ?? 1) < 1 || (r.prose ?? 1) < 1) : [];
  if (guardFails.length || usageMissing.length || overall < MIN_SCORE || checkFails.length || stoppedAtCap) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
