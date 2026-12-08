// GET /api/agent/answer?id=XXXXXXXXXXXX -> the stored answer, as produced.
import { NextRequest, NextResponse } from "next/server";
import { ID_PATTERN } from "../lib/share";
import { getAnswer } from "../lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!ID_PATTERN.test(id)) return NextResponse.json({ error: "bad_id" }, { status: 400 });
  try {
    const a = await getAnswer(id);
    if (!a) return NextResponse.json({ error: "not_found" }, { status: 404 });
    // A stored answer never changes, so it can be cached.
    return NextResponse.json({ ...a, stored: true }, { headers: { "Cache-Control": "public, max-age=86400, immutable" } });
  } catch (e) {
    console.error("answer read failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "read_failed" }, { status: 502 });
  }
}
