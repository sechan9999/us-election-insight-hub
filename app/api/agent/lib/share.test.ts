// Run: npm run test:agent
import { test } from "node:test";
import assert from "node:assert/strict";
import { ID_PATTERN, shareId, signShare, verifyShare, type ShareRecord } from "./share";
import { validateFeedback } from "./feedback";

const SECRET = "x".repeat(40);
const rec = (created_at = new Date().toISOString()): ShareRecord => ({
  v: 1, question: "2025년 서울특별시|종로구 투표율은?", lang: "ko",
  answer: "투표율은 78.8405%입니다.", steps: [{ tool: "turnout", ok: true, data: { turnout_pct: 78.8405 } }],
  citations: [], model: "muse-spark-1.3", source: "test", fallback: false, created_at, revision: "r1",
});

test("a signed answer verifies and keeps its content", () => {
  const r = rec();
  const t = signShare(r, SECRET);
  assert.deepEqual(verifyShare(t, SECRET), r);
  assert.match(shareId(t), ID_PATTERN);
  assert.equal(shareId(t), shareId(signShare(r, SECRET)), "same answer -> same id");
});

test("an edited figure fails verification", () => {
  const t = signShare(rec(), SECRET);
  const [payload, sig] = t.split(".");
  const forged = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  forged.answer = "투표율은 99.9999%입니다.";
  const forgedToken = `${Buffer.from(JSON.stringify(forged)).toString("base64url")}.${sig}`;
  assert.equal(verifyShare(forgedToken, SECRET), null);
});

test("wrong secret, stale token, junk and oversize are rejected", () => {
  assert.equal(verifyShare(signShare(rec(), SECRET), "y".repeat(40)), null);
  const old = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
  assert.equal(verifyShare(signShare(rec(old), SECRET), SECRET), null);
  for (const junk of [undefined, 42, "", "abc", "a.b", "x".repeat(200_001)]) assert.equal(verifyShare(junk, SECRET), null);
});

test("feedback validation", () => {
  assert.deepEqual(validateFeedback({ note: "짧음" }), { ok: false, error: "note_length" });
  assert.deepEqual(validateFeedback({ note: "x".repeat(1001) }), { ok: false, error: "note_length" });
  assert.deepEqual(validateFeedback({ note: "투표수가 상황표와 다릅니다", source_url: "javascript:alert(1)" }), { ok: false, error: "bad_source_url" });
  const ok = validateFeedback({ note: " 투표수가 상황표와 다릅니다 ", source_url: "https://storage.googleapis.com/k21-tally-archive/index.html", kind: "bogus", lang: "en" });
  assert.deepEqual(ok, { ok: true, kind: "wrong_figure", note: "투표수가 상황표와 다릅니다", source_url: "https://storage.googleapis.com/k21-tally-archive/index.html", lang: "en" });
});
