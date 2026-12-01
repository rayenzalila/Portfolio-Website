/**
 * A tiny lexer for "zl", the fake language `rayen.zl` is written in.
 *
 * One left-to-right pass, no regex backtracking: at each position we look at the current
 * character and consume the longest token that starts there. Whitespace is skipped but every
 * token keeps its `start`/`end` offsets, so callers can rebuild the exact source (including
 * spaces and newlines) by slicing between tokens. That is what the hero highlighter does.
 */

export type TokenType = "keyword" | "ident" | "string" | "number" | "punct" | "comment";

export type Token = {
  type: TokenType;
  /** The token's text. For strings this includes the quotes, so `source.slice(start, end) === value`. */
  value: string;
  /** Offset of the first character (inclusive). */
  start: number;
  /** Offset after the last character (exclusive). */
  end: number;
};

export const KEYWORDS: ReadonlySet<string> = new Set([
  "let",
  "fn",
  "return",
  "if",
  "else",
  "true",
  "false",
  "null",
]);

const PUNCT = new Set(["{", "}", "[", "]", "(", ")", ",", ":", ";", ".", "=", "|"]);

export class LexError extends Error {
  constructor(
    message: string,
    readonly offset: number,
  ) {
    super(`${message} at offset ${offset}`);
    this.name = "LexError";
  }
}

const isDigit = (c: string) => c >= "0" && c <= "9";
const isIdentStart = (c: string) => /[\p{L}_]/u.test(c);
const isIdentPart = (c: string) => /[\p{L}\p{N}_]/u.test(c);
const isSpace = (c: string) => c === " " || c === "\t" || c === "\n" || c === "\r";

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < source.length) {
    const c = source[i];

    if (isSpace(c)) {
      i++;
      continue;
    }

    const start = i;

    // Line comment: `//` up to (not including) the newline.
    if (c === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      tokens.push({ type: "comment", value: source.slice(start, i), start, end: i });
      continue;
    }

    // String: double quotes, `\"` and `\\` escapes, must close on the same line.
    if (c === '"') {
      i++;
      while (i < source.length && source[i] !== '"') {
        if (source[i] === "\n") throw new LexError("Unterminated string", start);
        i += source[i] === "\\" ? 2 : 1;
      }
      if (i >= source.length) throw new LexError("Unterminated string", start);
      i++; // closing quote
      tokens.push({ type: "string", value: source.slice(start, i), start, end: i });
      continue;
    }

    // Number: integer or decimal (`21`, `0.42`). A trailing `.` is left for the punct rule.
    if (isDigit(c)) {
      while (isDigit(source[i] ?? "")) i++;
      if (source[i] === "." && isDigit(source[i + 1] ?? "")) {
        i++;
        while (isDigit(source[i] ?? "")) i++;
      }
      tokens.push({ type: "number", value: source.slice(start, i), start, end: i });
      continue;
    }

    if (isIdentStart(c)) {
      while (i < source.length && isIdentPart(source[i])) i++;
      const value = source.slice(start, i);
      tokens.push({ type: KEYWORDS.has(value) ? "keyword" : "ident", value, start, end: i });
      continue;
    }

    if (PUNCT.has(c)) {
      i++;
      tokens.push({ type: "punct", value: c, start, end: i });
      continue;
    }

    throw new LexError(`Unexpected character ${JSON.stringify(c)}`, start);
  }

  return tokens;
}
