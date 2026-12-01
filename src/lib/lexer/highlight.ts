import { tokenize, type Token } from "./index";

/** Colour role of a piece of source, mapped 1:1 to the syntax colour tokens in globals.css. */
export type SyntaxRole = "kw" | "str" | "num" | "fn" | "cm" | "punct" | "plain";

export type Segment = {
  text: string;
  role: SyntaxRole;
  /** Offset of `text` in the whole source. Lets the typing animation slice by character. */
  start: number;
};

export type Line = Segment[];

const ROLE_BY_TYPE = {
  keyword: "kw",
  string: "str",
  number: "num",
  comment: "cm",
  punct: "punct",
  ident: "plain",
} as const satisfies Record<Token["type"], SyntaxRole>;

/**
 * Semantic pass on top of the lexer (what an editor's highlighter does):
 * - `ident(`            → function call  (`compile(`)
 * - `Ident.Ident {`     → constructor     (`Rayen.Zalila {`) — the whole dotted path
 */
function roles(tokens: Token[]): SyntaxRole[] {
  const out: SyntaxRole[] = tokens.map((t) => ROLE_BY_TYPE[t.type]);
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== "ident") continue;
    const next = tokens[i + 1];
    if (next?.value === "(") out[i] = "fn";
    if (next?.value === "{") {
      // Walk back over `A.B.C` and colour every part.
      let j = i;
      while (j >= 2 && tokens[j - 1].value === "." && tokens[j - 2].type === "ident") j -= 2;
      for (let k = j; k <= i; k++) out[k] = "fn";
    }
  }
  return out;
}

/**
 * Source → lines of coloured segments, whitespace included, so concatenating every segment of
 * every line (joined by "\n") gives back the exact source.
 */
export function highlight(source: string): Line[] {
  const tokens = tokenize(source);
  const tokenRoles = roles(tokens);
  const flat: Segment[] = [];
  let cursor = 0;

  const pushGap = (until: number) => {
    if (until > cursor)
      flat.push({ text: source.slice(cursor, until), role: "plain", start: cursor });
  };

  tokens.forEach((token, i) => {
    pushGap(token.start);
    flat.push({ text: token.value, role: tokenRoles[i], start: token.start });
    cursor = token.end;
  });
  pushGap(source.length);

  // Split on newlines (they only ever live in whitespace gaps).
  const lines: Line[] = [[]];
  for (const seg of flat) {
    const parts = seg.text.split("\n");
    let offset = seg.start;
    parts.forEach((part, p) => {
      if (p > 0) {
        lines.push([]);
        offset += 1; // the "\n" itself
      }
      if (part) lines[lines.length - 1].push({ text: part, role: seg.role, start: offset });
      offset += part.length;
    });
  }
  return lines;
}
