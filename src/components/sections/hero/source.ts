import { highlight, type Line } from "@/lib/lexer/highlight";

export type HeroSourceInput = {
  comment: string;
  firstName: string;
  lastName: string;
  builds: readonly string[];
  stack: readonly string[];
  status: string;
};

export type HeroSource = {
  lines: Line[];
  /** Total characters, newlines included: the typing animation counts up to this. */
  length: number;
  /** Source offsets of the `Rayen`, `.`, `Zalila` tokens — the ones that fly into the <h1>. */
  name: { first: number; dot: number; last: number };
};

const zlString = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/**
 * Writes rayen.zl from profile data + translated strings, then runs it through the real zl
 * lexer. This runs on the server (at build time), so the lexer never ships to the browser:
 * the client only receives the coloured segments.
 */
export function buildHeroSource(input: HeroSourceInput): HeroSource {
  const name = `${input.firstName}.${input.lastName}`;
  const source = [
    `// ${input.comment}`,
    `let engineer = ${name} {`,
    `  builds:  [${input.builds.map(zlString).join(", ")}],`,
    `  stack:   ${input.stack.join(" | ")},`,
    `  status:  ${zlString(input.status)},`,
    `}`,
    `compile(engineer)`,
  ].join("\n");

  const first = source.indexOf(name);
  return {
    lines: highlight(source),
    length: source.length,
    name: { first, dot: first + input.firstName.length, last: first + input.firstName.length + 1 },
  };
}
