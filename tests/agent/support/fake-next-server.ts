// Minimal stand-in for "next/server" in offline tests. The agent route only
// uses NextResponse.json and the NextRequest type (a standard Request works).
export class NextResponse extends Response {
  static json(body: unknown, init?: ResponseInit): Response {
    return Response.json(body, init);
  }
}
// route.ts imports NextRequest as a value, so it must exist at runtime.
export class NextRequest extends Request {}
