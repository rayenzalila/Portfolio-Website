import type { SearchLocale } from "./stopwords";
import { normalize, stem, terms, toTerm } from "./tokenize";

export { normalize, stem, terms, tokenize, toTerm, type Token } from "./tokenize";
export { STOPWORDS, type SearchLocale } from "./stopwords";
export { excerpt, highlight, type Segment } from "./highlight";

/**
 * BM25 ranking, written from scratch.
 *
 * For a query Q and a document D:
 *
 *   score(D, Q) = Σ_{t ∈ Q} idf(t) · Σ_{f ∈ fields} w_f · tf·(k1 + 1) / (tf + k1·(1 − b + b·|D_f| / avg|f|))
 *
 *   idf(t) = ln(1 + (N − df + 0.5) / (df + 0.5))      (the "+1" keeps it positive for common terms)
 *
 * - k1 = 1.5: how fast extra occurrences of a word stop helping (term-frequency saturation).
 * - b = 0.75: how much a long field is penalized compared with the average one.
 * - Fields (title, keywords, body) are scored separately, each against its own average length,
 *   then weighted: a word in a title counts more than the same word deep in a feature list.
 *
 * The index is built once at build time and shipped as plain JSON (`SerializedIndex`); the
 * browser only runs `search()` against it.
 */

export const DEFAULT_K1 = 1.5;
export const DEFAULT_B = 0.75;

export type DocInput<F extends string = string> = {
  id: string;
  fields: Partial<Record<F, string>>;
};

export type IndexOptions<F extends string = string> = {
  locale: SearchLocale;
  /** Field name → weight. Fields not listed here are ignored. */
  fields: Record<F, number>;
  k1?: number;
  b?: number;
};

/** One occurrence list entry: [document index, field index, term frequency]. */
export type Posting = [doc: number, field: number, tf: number];

export type SerializedIndex = {
  v: 1;
  locale: SearchLocale;
  k1: number;
  b: number;
  fields: string[];
  weights: number[];
  ids: string[];
  /** lengths[doc][field] = number of terms in that field. */
  lengths: number[][];
  /** Average field length across all documents, per field. */
  avg: number[];
  postings: Record<string, Posting[]>;
};

export function buildIndex<F extends string>(
  docs: DocInput<F>[],
  { locale, fields, k1 = DEFAULT_K1, b = DEFAULT_B }: IndexOptions<F>,
): SerializedIndex {
  const names = Object.keys(fields) as F[];
  const postings: Record<string, Posting[]> = {};
  const lengths = docs.map((doc, d) =>
    names.map((name, f) => {
      const list = terms(doc.fields[name] ?? "", locale);
      const counts = new Map<string, number>();
      for (const term of list) counts.set(term, (counts.get(term) ?? 0) + 1);
      for (const [term, tf] of counts) (postings[term] ??= []).push([d, f, tf]);
      return list.length;
    }),
  );
  const avg = names.map((_, f) => {
    const total = lengths.reduce((sum, row) => sum + row[f], 0);
    return docs.length > 0 ? total / docs.length : 0;
  });

  return {
    v: 1,
    locale,
    k1,
    b,
    fields: names,
    weights: names.map((n) => fields[n]),
    ids: docs.map((d) => d.id),
    lengths,
    avg,
    postings,
  };
}

/** Number of documents containing the term (in any field). */
export function docFrequency(index: SerializedIndex, term: string): number {
  const list = index.postings[term];
  if (!list) return 0;
  return new Set(list.map(([d]) => d)).size;
}

export function idf(index: SerializedIndex, term: string): number {
  const n = index.ids.length;
  const df = docFrequency(index, term);
  return Math.log(1 + (n - df + 0.5) / (df + 0.5));
}

export type SearchHit = {
  id: string;
  score: number;
  /** Index terms that matched in this document: feed them to `highlight()`. */
  matched: string[];
};

export type SearchOptions = {
  /**
   * Search-as-you-type: a query word with no exact match in the index (or the last word, still
   * being typed) also matches index terms that start with it: "type" finds "typescript".
   * Prefix matches count a bit less than exact ones.
   */
  prefix?: boolean;
  limit?: number;
};

const PREFIX_WEIGHT = 0.7;
const PREFIX_MIN = 2;
const PREFIX_MAX_EXPANSIONS = 12;

/** Query word → the index terms it stands for, each with a weight. */
function expand(
  index: SerializedIndex,
  vocab: string[],
  word: string,
  isLast: boolean,
  prefix: boolean,
): [string, number][] {
  const out: [string, number][] = [];
  if (index.postings[word]) out.push([word, 1]);
  if (prefix && word.length >= PREFIX_MIN && (isLast || out.length === 0)) {
    for (const term of vocab) {
      if (term !== word && term.startsWith(word)) out.push([term, PREFIX_WEIGHT]);
      if (out.length > PREFIX_MAX_EXPANSIONS) break;
    }
  }
  return out;
}

const vocabCache = new WeakMap<SerializedIndex, string[]>();
function vocabulary(index: SerializedIndex): string[] {
  let vocab = vocabCache.get(index);
  if (!vocab) {
    vocab = Object.keys(index.postings).sort();
    vocabCache.set(index, vocab);
  }
  return vocab;
}

/**
 * Query → terms, through the same pipeline as the documents. One exception in prefix mode:
 * the last word keeps stopwords, because it may be the start of a longer word ("do" on the
 * way to "documents"). It can't match exactly (stopwords aren't indexed), only as a prefix.
 */
function queryWords(query: string, index: SerializedIndex, prefix: boolean): string[] {
  const words = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.flatMap((w, i) => {
    const term = toTerm(w, index.locale);
    if (term) return [term];
    return prefix && i === words.length - 1 ? [stem(normalize(w))] : [];
  });
}

export function search(
  index: SerializedIndex,
  query: string,
  { prefix = false, limit = Infinity }: SearchOptions = {},
): SearchHit[] {
  const words = [...new Set(queryWords(query, index, prefix))];
  if (words.length === 0) return [];

  const vocab = prefix ? vocabulary(index) : [];
  const { k1, b, avg, weights, lengths } = index;
  const scores = new Map<number, { score: number; matched: Set<string> }>();

  words.forEach((word, i) => {
    for (const [term, weight] of expand(index, vocab, word, i === words.length - 1, prefix)) {
      const termIdf = idf(index, term);
      for (const [d, f, tf] of index.postings[term]) {
        const norm = avg[f] > 0 ? 1 - b + (b * lengths[d][f]) / avg[f] : 1;
        const part = weight * weights[f] * termIdf * ((tf * (k1 + 1)) / (tf + k1 * norm));
        const entry = scores.get(d) ?? { score: 0, matched: new Set<string>() };
        entry.score += part;
        entry.matched.add(term);
        scores.set(d, entry);
      }
    }
  });

  return [...scores.entries()]
    .map(([d, { score, matched }]) => ({ id: index.ids[d], score, matched: [...matched] }))
    .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id))
    .slice(0, limit);
}
