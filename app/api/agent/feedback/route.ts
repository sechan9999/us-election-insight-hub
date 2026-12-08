// POST /api/agent/feedback {token? | answer_id?, kind, note, source_url?, lang}
// A report always points at a stored, immutable answer: with a token the
// answer is stored first (same id as its permalink).
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ID_PATTERN, shareId, shareSecret, verifyShare } from "../lib/share";
import { getAnswer, insertAnswer, insertFeedback } from "../lib/store";
import { makeRateLimiter } from "../lib/ratelimit";
import { validateFeedback } from "../lib/feedback";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const limited = makeRateLimiter(5);
export async function POST(req: NextRequest) {
  if (limited(req)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const v = validateFeedback(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  try {
    let answerId: string;
    if (typeof body.token === "string") {
      const secret = shareSecret();
      if (!secret) return NextResponse.json({ error: "share_not_configured" }, { status: 503 });
      const rec = verifyShare(body.token, secret);
      if (!rec) return NextResponse.json({ error: "invalid_or_expired_token" }, { status: 400 });
      answerId = shareId(body.token);
      await insertAnswer(answerId, rec);
    } else if (typeof body.answer_id === "string" && ID_PATTERN.test(body.answer_id)) {
      if (!(await getAnswer(body.answer_id))) return NextResponse.json({ error: "answer_not_found" }, { status: 404 });
      answerId = body.answer_id;
    } else {
      return NextResponse.json({ error: "answer_required" }, { status: 400 });
    }
    const id = randomUUID();
    await insertFeedback({ id, answer_id: answerId, kind: v.kind, note: v.note, source_url: v.source_url, lang: v.lang });
    console.log(JSON.stringify({ severity: "NOTICE", event: "agent_feedback", id, answer_id: answerId, kind: v.kind }));
    return NextResponse.json({ ok: true, feedback_id: id, answer_id: answerId, url: `/kr/agent?a=${answerId}` });
  } catch (e) {
    console.error("feedback failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "store_failed" }, { status: 502 });
  }
}
