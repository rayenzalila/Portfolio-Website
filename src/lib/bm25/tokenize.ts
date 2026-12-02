import { STOPWORDS, type SearchLocale } from "./stopwords";

/**
 * Text → index terms. The same pipeline runs on documents (at build time) and on queries
 * (in the browser), so both sides always agree:
 *
 *   split on anything that isn't a letter or digit ("Next.js" → next, js; "l'école" → l, école)
 *   → lowercase → strip accents (é → e, ç → c) → drop stopwords → light plural stemming.
 *
 * Every token keeps its offsets in the ORIGINAL string, which is what lets the palette
 * highlight the exact matched word ("École") even though the index stores "ecole".
 */

export type Token = {
  /** Normalized index term, e.g. "ecole". */
  term: string;
  /** Offsets in the original text: text.slice(start, end) === "École". */
  start: number;
  end: number;
};

const WORD = /[\p{L}\p{N}]+/gu;
const MARKS = /\p{M}+/gu;

/** Lowercase + strip accents: "Été" → "ete". NFD splits "é" into "e" + a combining mark. */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(MARKS, "").toLowerCase();
}

/**
 * Plural stemming, deliberately tiny: drop a final "s" (not "ss") on words longer than 3
 * letters. Covers English and French regular plurals (projects → project, universités →
 * universite) without a real stemmer's surprises. "express" and "bus" stay as they are.
 */
export function stem(term: string): string {
  return term.length > 3 && term.endsWith("s") && !term.endsWith("ss") ? term.slice(0, -1) : term;
}

/** One word → its index term, or null if it's a stopword. */
export function toTerm(word: string, locale: SearchLocale): string | null {
  const norm = normalize(word);
  if (norm.length === 0 || STOPWORDS[locale].has(norm)) return null;
  return stem(norm);
}

export function tokenize(text: string, locale: SearchLocale): Token[] {
  const tokens: Token[] = [];
  for (const match of text.matchAll(WORD)) {
    const term = toTerm(match[0], locale);
    if (term) tokens.push({ term, start: match.index, end: match.index + match[0].length });
  }
  return tokens;
}

/** Just the terms, for indexing and querying. */
export function terms(text: string, locale: SearchLocale): string[] {
  return tokenize(text, locale).map((t) => t.term);
}
