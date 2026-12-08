// POST /api/agent/share {token} -> {id, url}
// Stores an answer only when its server signature verifies (lib/share.ts).
import { NextRequest, NextResponse } from "next/server";
import { shareId, shareSecret, verifyShare } from "../lib/share";
import { insertAnswer } from "../lib/store";
import { makeRateLimiter } from "../lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const limited = makeRateLimiter(10);

export async function POST(req: NextRequest) {
  if (limited(req)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const secret = shareSecret();
  if (!secret) return NextResponse.json({ error: "share_not_configured" }, { status: 503 });
  const { token } = await req.json().catch(() => ({}));
  const rec = verifyShare(token, secret);
  if (!rec) return NextResponse.json({ error: "invalid_or_expired_token" }, { status: 400 });
  const id = shareId(token);
  try {
    await insertAnswer(id, rec);
  } catch (e) {
    console.error("share insert failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "store_failed" }, { status: 502 });
  }
  console.log(JSON.stringify({ severity: "INFO", event: "agent_share", id }));
  return NextResponse.json({ id, url: `/kr/agent?a=${id}` });
}
