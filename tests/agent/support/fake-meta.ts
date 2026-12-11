// Scripted stand-in for the Meta Model API (fetch to api.meta.ai).
// Each scripted turn is either a list of output items or an HTTP error code.
// Every request body is recorded, so tests can check the model, temperature,
// tools and system prompt that the route really sent.
type Turn = { output: Record<string, unknown>[]; usage?: Record<string, unknown> } | { status: number };
export const metaRequests: Record<string, any>[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
let script: Turn[] = [];
let repeatLast = false;

export const USAGE = { input_tokens: 1000, output_tokens: 100, input_tokens_details: { cached_tokens: 200 }, output_tokens_details: { reasoning_tokens: 40 } };

export function scriptMeta(turns: Turn[], opts: { repeatLast?: boolean } = {}): void {
  script = [...turns];
  repeatLast = !!opts.repeatLast;
  metaRequests.length = 0;
}

export const fnCall = (name: string, args: Record<string, unknown>, id = `c${Math.random().toString(36).slice(2, 8)}`) =>
  ({ type: "function_call", name, arguments: JSON.stringify(args), call_id: id });
export const message = (text: string) =>
  ({ type: "message", content: [{ type: "output_text", text }] });

const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url instanceof Request ? url.url : url);
  if (!u.startsWith("https://api.meta.ai/")) throw new Error(`offline test: unexpected fetch to ${u}`);
  metaRequests.push(JSON.parse(String(init?.body ?? "{}")));
  const turn = script.length > 1 || !repeatLast ? script.shift() : script[0];
  if (!turn) throw new Error("fake Meta API: script exhausted");
  if ("status" in turn) return new Response(JSON.stringify({ error: "scripted" }), { status: turn.status });
  return Response.json({ output: turn.output, usage: turn.usage ?? USAGE });
}) as typeof fetch;
export { realFetch };
