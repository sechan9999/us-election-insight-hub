// Validation for wrong-figure reports (/api/agent/feedback).

const KINDS = new Set(["wrong_figure", "wrong_region", "missing_data", "other"]);

export function validateFeedback(body: Record<string, unknown>):
  { ok: true; kind: string; note: string; source_url: string | null; lang: string } | { ok: false; error: string } {
  const kind = typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : "wrong_figure";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length < 5 || note.length > 1000) return { ok: false, error: "note_length" };
  let source_url: string | null = null;
  if (typeof body.source_url === "string" && body.source_url.trim()) {
    const s = body.source_url.trim();
    if (s.length > 500 || !/^https?:\/\//i.test(s)) return { ok: false, error: "bad_source_url" };
    try { new URL(s); } catch { return { ok: false, error: "bad_source_url" }; }
    source_url = s;
  }
  const lang = body.lang === "en" ? "en" : "ko";
  return { ok: true, kind, note, source_url, lang };
}
