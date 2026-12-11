// Stand-in for "@google/genai" in offline tests. The Gemini fallback calls
// ai.models.generateContent; tests script its replies with setGeminiHandler.
// With no handler set, every call throws, so a test that reaches the
// fallback without meaning to fails loudly instead of calling Vertex.
type Handler = (req: Record<string, unknown>) => Promise<unknown> | unknown;
let handler: Handler | null = null;
export const geminiCalls: Record<string, unknown>[] = [];

export function setGeminiHandler(h: Handler | null): void { handler = h; }

export class GoogleGenAI {
  models = {
    generateContent: async (req: Record<string, unknown>) => {
      geminiCalls.push(req);
      if (!handler) throw new Error("fake @google/genai: no handler set (unexpected Gemini call)");
      return handler(req);
    },
  };
  constructor(_opts?: unknown) {}
}
