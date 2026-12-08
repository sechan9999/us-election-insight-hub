// BigQuery storage for shared answers and wrong-figure reports.
// Tables are created by bigquery/agent_store.sql. The Cloud Run service
// account needs roles/bigquery.dataEditor on these two tables only.

import { BigQuery } from "@google-cloud/bigquery";
import type { ShareRecord } from "./share";

const PROJECT = process.env.GOOGLE_CLOUD_PROJECT || "electoral-hub-510410";
const DATASET = process.env.AGENT_STORE_DATASET || "elections";
const ANSWERS = "agent_answers";
const FEEDBACK = "agent_feedback";

const bq = new BigQuery({ projectId: PROJECT });

export type StoredAnswer = Omit<ShareRecord, "v"> & { id: string };

export async function insertAnswer(id: string, rec: ShareRecord): Promise<void> {
  const row = {
    id, created_at: rec.created_at, stored_at: new Date().toISOString(),
    question: rec.question, lang: rec.lang, answer: rec.answer,
    steps: JSON.stringify(rec.steps), citations: JSON.stringify(rec.citations),
    model: rec.model, source: rec.source, fallback: rec.fallback, revision: rec.revision,
  };
  // insertId = id: BigQuery de-duplicates repeat shares of the same answer
  // on a best-effort basis; getAnswer reads LIMIT 1 either way.
  await bq.dataset(DATASET).table(ANSWERS).insert([{ insertId: id, json: row }], { raw: true });
}

export async function getAnswer(id: string): Promise<StoredAnswer | null> {
  const [rows] = await bq.query({
    query: `SELECT id, created_at, question, lang, answer, steps, citations, model, source, fallback, revision
            FROM \`${PROJECT}.${DATASET}.${ANSWERS}\` WHERE id = @id LIMIT 1`,
    params: { id }, types: { id: "STRING" }, maximumBytesBilled: "100000000",
  });
  const r = (rows as Record<string, unknown>[])[0];
  if (!r) return null;
  const ts = r.created_at as { value?: string } | string;
  return {
    id: String(r.id),
    created_at: typeof ts === "string" ? ts : String(ts?.value ?? ""),
    question: String(r.question), lang: String(r.lang), answer: String(r.answer),
    steps: JSON.parse(String(r.steps || "[]")), citations: JSON.parse(String(r.citations || "[]")),
    model: String(r.model), source: String(r.source), fallback: Boolean(r.fallback),
    revision: r.revision == null ? null : String(r.revision),
  };
}

export type FeedbackRow = {
  id: string; answer_id: string; kind: string; note: string;
  source_url: string | null; lang: string;
};

export async function insertFeedback(f: FeedbackRow): Promise<void> {
  const row = { ...f, created_at: new Date().toISOString(), status: "new" };
  await bq.dataset(DATASET).table(FEEDBACK).insert([{ insertId: f.id, json: row }], { raw: true });
}
