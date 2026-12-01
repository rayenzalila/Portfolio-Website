import { describe, expect, it } from "vitest";
import { lexProse } from "./prose";

describe("lexProse", () => {
  const curated = {
    Rayen: { type: "IDENT" as const },
    Sousse: { type: "STRING" as const, display: '"Sousse"' },
  };

  it("types numbers with the real lexer and curated words from the map", () => {
    const [words] = lexProse(["I'm Rayen, 21, from Sousse."], curated);
    expect(words.map((w) => [w.text, w.type, w.display])).toEqual([
      ["I'm", null, "I'm"],
      ["Rayen,", "IDENT", "Rayen"],
      ["21,", "NUMBER", "21"],
      ["from", null, "from"],
      ["Sousse.", "STRING", '"Sousse"'],
    ]);
  });

  it("keeps every word so the paragraph can be rebuilt", () => {
    const text = "Next: more full-stack products — and a master's.";
    const [words] = lexProse([text], {});
    expect(words.map((w) => w.text).join(" ")).toBe(text);
  });
});
