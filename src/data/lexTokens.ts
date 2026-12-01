import type { ChipType, CuratedToken } from "@/lib/lexer/prose";

/**
 * 01 · Lex — the semantic words of the bio and how they show up as tokens.
 * Numbers (21, 2027) are typed by the real zl lexer, not listed here.
 * Keys are the bare word as written in profile.bio (punctuation stripped).
 */
type LexTokens = {
  words: Record<string, CuratedToken>;
  /** The legend row above the prose (mockup): one sample chip per token type. */
  legend: { type: ChipType; display: string }[];
};

const shared: Record<string, CuratedToken> = {
  Rayen: { type: "IDENT" },
  Sousse: { type: "STRING", display: '"Sousse"' },
  Freeness: { type: "STRING", display: '"Freeness"' },
  Unilane: { type: "IDENT" },
  API: { type: "IDENT" },
  Android: { type: "STRING", display: '"Android"' },
  iOS: { type: "STRING", display: '"iOS"' },
  Europe: { type: "STRING", display: '"Europe"' },
};

const legend: LexTokens["legend"] = [
  { type: "IDENT", display: "Rayen" },
  { type: "NUMBER", display: "21" },
  { type: "STRING", display: '"Sousse"' },
  { type: "KEYWORD", display: "builds" },
  { type: "FN", display: "ships()" },
  { type: "NUMBER", display: "2027" },
];

export const LEX_TOKENS: Record<"en" | "fr", LexTokens> = {
  en: {
    words: {
      ...shared,
      built: { type: "KEYWORD" },
      building: { type: "KEYWORD" },
      owning: { type: "FN", display: "owning()" },
      turning: { type: "FN", display: "turning()" },
    },
    legend,
  },
  fr: {
    words: {
      ...shared,
      développé: { type: "KEYWORD" },
      construis: { type: "KEYWORD" },
      prendre: { type: "FN", display: "prendre()" },
      transformer: { type: "FN", display: "transformer()" },
    },
    legend,
  },
};
