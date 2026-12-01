import { LexError, tokenize } from "./index";

/** Token kinds shown on the 01 · Lex chips. */
export type ChipType = "IDENT" | "NUMBER" | "STRING" | "KEYWORD" | "FN" | "COMMENT";

export type CuratedToken = {
  type: ChipType;
  /** What the chip shows, e.g. `"Sousse"` with quotes or `ships()`. Defaults to the word. */
  display?: string;
};

export type ProseWord = {
  /** The word exactly as it appears in the paragraph, punctuation included. */
  text: string;
  /** null = an ordinary word: a plain, unlabelled chip. */
  type: ChipType | null;
  display: string;
};

const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * What the real zl lexer says about a bare word: a lone NUMBER or KEYWORD token is kept,
 * everything else (identifiers, apostrophes, accents the lexer rejects…) is plain prose.
 */
function lexWord(core: string): ChipType | null {
  try {
    const tokens = tokenize(core);
    if (tokens.length !== 1) return null;
    if (tokens[0].type === "number") return "NUMBER";
    if (tokens[0].type === "keyword") return "KEYWORD";
    return null;
  } catch (error) {
    if (error instanceof LexError) return null;
    throw error;
  }
}

/**
 * Splits paragraphs into words and types each one: curated map first (the semantic words),
 * then the zl lexer. Whitespace is dropped: words are rejoined with single spaces.
 */
export function lexProse(
  paragraphs: readonly string[],
  curated: Readonly<Record<string, CuratedToken>>,
): ProseWord[][] {
  return paragraphs.map((paragraph) =>
    paragraph
      .split(/\s+/)
      .filter(Boolean)
      .map((text) => {
        const core = text.replace(EDGE_PUNCT, "");
        const hit = curated[core];
        if (hit) return { text, type: hit.type, display: hit.display ?? core };
        const type = core ? lexWord(core) : null;
        return { text, type, display: type ? core : text };
      }),
  );
}
