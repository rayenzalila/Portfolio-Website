import { describe, expect, it } from "vitest";
import { highlight } from "./highlight";
import { LexError, tokenize } from "./index";

const types = (src: string) => tokenize(src).map((t) => [t.type, t.value]);

describe("tokenize", () => {
  it("classifies keywords, identifiers and punctuation", () => {
    expect(types("let engineer = Rayen.Zalila {")).toEqual([
      ["keyword", "let"],
      ["ident", "engineer"],
      ["punct", "="],
      ["ident", "Rayen"],
      ["punct", "."],
      ["ident", "Zalila"],
      ["punct", "{"],
    ]);
  });

  it("keeps exact offsets so the source can be rebuilt", () => {
    const src = 'builds:  ["web", "data"],';
    for (const t of tokenize(src)) expect(src.slice(t.start, t.end)).toBe(t.value);
    expect(tokenize(src)[0]).toEqual({ type: "ident", value: "builds", start: 0, end: 6 });
  });

  it("reads strings with escapes, quotes included", () => {
    expect(types('"open to opportunities" "say \\"hi\\""')).toEqual([
      ["string", '"open to opportunities"'],
      ["string", '"say \\"hi\\""'],
    ]);
  });

  it("reads integers and decimals, leaving a trailing dot as punctuation", () => {
    expect(types("21 0.42 7.")).toEqual([
      ["number", "21"],
      ["number", "0.42"],
      ["number", "7"],
      ["punct", "."],
    ]);
  });

  it("reads a line comment up to the newline, unicode included", () => {
    expect(types("// ingénieur · sousse\ncompile(x)")).toEqual([
      ["comment", "// ingénieur · sousse"],
      ["ident", "compile"],
      ["punct", "("],
      ["ident", "x"],
      ["punct", ")"],
    ]);
  });

  it("throws a LexError with the offset on unknown characters and open strings", () => {
    expect(() => tokenize("let a = #")).toThrow(LexError);
    expect(() => tokenize("let a = #")).toThrow(/offset 8/);
    expect(() => tokenize('"no end\n"')).toThrow(/Unterminated string at offset 0/);
  });
});

describe("highlight", () => {
  const src = 'let e = Rayen.Zalila {\n  status: "open",\n}\ncompile(e)';

  it("round-trips the exact source, whitespace included", () => {
    const rebuilt = highlight(src)
      .map((line) => line.map((s) => s.text).join(""))
      .join("\n");
    expect(rebuilt).toBe(src);
  });

  it("colours constructors and function calls", () => {
    const fn = highlight(src)
      .flat()
      .filter((s) => s.role === "fn")
      .map((s) => s.text);
    expect(fn).toEqual(["Rayen", ".", "Zalila", "compile"]);
  });
});
