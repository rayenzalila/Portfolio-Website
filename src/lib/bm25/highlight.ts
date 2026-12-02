import type { SearchLocale } from "./stopwords";
import { tokenize } from "./tokenize";

/** A run of display text, flagged when it is a matched word. */
export type Segment = { text: string; match: boolean };

/**
 * Splits `text` into plain and matched segments. A word is matched when its index term is one
 * of `matched` (the terms a search hit reports), so accents and case don't matter:
 * the term "ecole" highlights "École" in the original text.
 */
export function highlight(
  text: string,
  matched: Iterable<string>,
  locale: SearchLocale,
): Segment[] {
  const set = new Set(matched);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const token of tokenize(text, locale)) {
    if (!set.has(token.term)) continue;
    if (token.start > cursor)
      segments.push({ text: text.slice(cursor, token.start), match: false });
    segments.push({ text: text.slice(token.start, token.end), match: true });
    cursor = token.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments;
}

/**
 * A short window of `text` around the first matched word, cut on word boundaries, with "…"
 * where it was trimmed. Returns null when no word matches (nothing worth showing).
 */
export function excerpt(
  text: string,
  matched: Iterable<string>,
  locale: SearchLocale,
  radius = 36,
): string | null {
  const set = new Set(matched);
  const hit = tokenize(text, locale).find((t) => set.has(t.term));
  if (!hit) return null;

  let start = Math.max(0, hit.start - radius);
  let end = Math.min(text.length, hit.end + radius);
  if (start > 0) {
    const space = text.indexOf(" ", start);
    start = space !== -1 && space < hit.start ? space + 1 : start;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    end = space > hit.end ? space : end;
  }
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}
