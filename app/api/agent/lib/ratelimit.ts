// Per-instance, per-IP fixed-window rate limit for the share and feedback
// routes (same approach as /api/agent).
import type { NextRequest } from "next/server";

export function makeRateLimiter(limit: number, windowMs = 60_000) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return function limited(req: NextRequest): boolean {
    const fwd = req.headers.get("x-forwarded-for");
    const ip = (fwd ? fwd.split(",")[0].trim() : null) || "unknown";
    const now = Date.now();
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    const b = buckets.get(ip);
    if (!b || b.resetAt <= now) { buckets.set(ip, { count: 1, resetAt: now + windowMs }); return false; }
    b.count += 1;
    return b.count > limit;
  };
}
