// Signed share tokens for agent answers.
// /api/agent attaches a token to every answer it produces. A permalink is
// created only from a token whose HMAC verifies, so a stored answer is
// exactly what the server returned: a client cannot edit a figure and then
// publish it under the site's name. Nothing is stored until the user asks
// for a link or reports a wrong figure.

import { createHmac, timingSafeEqual } from "node:crypto";

export type ShareRecord = {
  v: 1;
  question: string;
  lang: string;
  answer: string;
  steps: unknown[];
  citations: unknown[];
  model: string;
  source: string;
  fallback: boolean;
  created_at: string; // ISO time the server produced the answer
  revision: string | null; // Cloud Run revision (K_REVISION)
};

export const MAX_TOKEN_BYTES = 200_000;
export const MAX_TOKEN_AGE_MS = 24 * 60 * 60 * 1000;
export const ID_PATTERN = /^[A-Za-z0-9_-]{12}$/;

export function shareSecret(): string | undefined {
  const s = process.env.AGENT_SHARE_SECRET;
  return s && s.length >= 32 ? s : undefined;
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const mac = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest();

export function signShare(rec: ShareRecord, secret: string): string {
  const payload = b64url(JSON.stringify(rec));
  return `${payload}.${b64url(mac(payload, secret))}`;
}

// Returns the record when the signature is valid and the token is fresh.
export function verifyShare(token: unknown, secret: string, now = Date.now()): ShareRecord | null {
  if (typeof token !== "string" || token.length > MAX_TOKEN_BYTES) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  let given: Buffer;
  try { given = Buffer.from(token.slice(dot + 1), "base64url"); } catch { return null; }
  const want = mac(payload, secret);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  let rec: ShareRecord;
  try { rec = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); } catch { return null; }
  if (rec?.v !== 1 || typeof rec.answer !== "string" || typeof rec.question !== "string") return null;
  const t = Date.parse(rec.created_at);
  if (!Number.isFinite(t) || now - t > MAX_TOKEN_AGE_MS || t - now > 60_000) return null;
  return rec;
}

// Stable 12-char id from the signature: the same answer always gets the
// same link, and re-sharing does not create a new one.
export function shareId(token: string): string {
  return token.slice(token.lastIndexOf(".") + 1, token.lastIndexOf(".") + 13);
}
