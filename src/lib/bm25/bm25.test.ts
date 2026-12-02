import { describe, expect, it } from "vitest";
import {
  DEFAULT_B,
  DEFAULT_K1,
  buildIndex,
  docFrequency,
  excerpt,
  highlight,
  idf,
  normalize,
  search,
  stem,
  terms,
  tokenize,
} from ".";

describe("tokenize", () => {
  it("lowercases, strips accents and splits on punctuation", () => {
    expect(terms("Next.js + TypeScript", "en")).toEqual(["next", "js", "typescript"]);
    expect(normalize("École Été ÇA")).toBe("ecole ete ca");
  });

  it("drops stopwords for the given locale only", () => {
    expect(terms("the project is in build", "en")).toEqual(["project", "build"]);
    expect(terms("le projet est à Sousse", "fr")).toEqual(["projet", "sousse"]);
    // "le" is a French stopword, not an English one.
    expect(terms("le", "en")).toEqual(["le"]);
  });

  it("splits French elisions and drops the article", () => {
    expect(terms("l'École Polytechnique", "fr")).toEqual(["ecole", "polytechnique"]);
  });

  it("stems regular plurals in both languages, but not -ss words", () => {
    expect(terms("projects universités", "fr")).toEqual(["project", "universite"]);
    expect(stem("express")).toBe("express");
    expect(stem("bus")).toBe("bus");
  });

  it("keeps offsets into the original text", () => {
    const text = "Diplôme à l'École";
    const [, ecole] = tokenize(text, "fr");
    expect(ecole.term).toBe("ecole");
    expect(text.slice(ecole.start, ecole.end)).toBe("École");
  });
});

describe("BM25", () => {
  const docs = [
    { id: "d1", fields: { body: "apple banana" } },
    { id: "d2", fields: { body: "apple apple cherry" } },
    { id: "d3", fields: { body: "cherry" } },
  ];
  const index = buildIndex(docs, { locale: "en", fields: { body: 1 } });

  it("uses k1 = 1.5 and b = 0.75 by default", () => {
    expect(DEFAULT_K1).toBe(1.5);
    expect(DEFAULT_B).toBe(0.75);
    expect(index.k1).toBe(1.5);
    expect(index.b).toBe(0.75);
  });

  it("computes document frequency and idf", () => {
    expect(docFrequency(index, "apple")).toBe(2);
    expect(idf(index, "apple")).toBeCloseTo(Math.log(1 + 1.5 / 2.5), 10);
    // A term in every document still gets a small positive idf.
    const all = buildIndex([{ id: "a", fields: { body: "x" } }], {
      locale: "en",
      fields: { body: 1 },
    });
    expect(idf(all, "x")).toBeGreaterThan(0);
  });

  it("matches a hand-computed score", () => {
    // N = 3, df(apple) = 2, avg length = (2 + 3 + 1) / 3 = 2.
    const termIdf = Math.log(1.6);
    // d1: tf 1, length 2 → norm 1 → 1·2.5 / (1 + 1.5) = 1
    // d2: tf 2, length 3 → norm 0.25 + 0.75·1.5 = 1.375 → 2·2.5 / (2 + 1.5·1.375)
    const d2 = (termIdf * 5) / (2 + 1.5 * 1.375);
    const hits = search(index, "apple");
    expect(hits.map((h) => h.id)).toEqual(["d2", "d1"]);
    expect(hits[0].score).toBeCloseTo(d2, 10);
    expect(hits[1].score).toBeCloseTo(termIdf, 10);
  });

  it("saturates term frequency (k1) and penalizes long fields (b)", () => {
    const i = buildIndex(
      [
        { id: "short", fields: { body: "react" } },
        { id: "long", fields: { body: "react with a lot of other unrelated words around it" } },
        { id: "spam", fields: { body: "react react react react react react react react" } },
      ],
      { locale: "en", fields: { body: 1 } },
    );
    const [first, second] = search(i, "react");
    expect(first.id).toBe("spam");
    expect(second.id).toBe("short");
    // 8× the occurrences gives far less than 8× the score.
    expect(first.score / second.score).toBeLessThan(2.5);
  });

  it("weights fields: a title match beats a body match", () => {
    const i = buildIndex(
      [
        { id: "body", fields: { title: "Vitanova", body: "PostgreSQL PHP" } },
        { id: "title", fields: { title: "PostgreSQL", body: "Data" } },
      ],
      { locale: "en", fields: { title: 3, body: 1 } },
    );
    expect(search(i, "postgresql")[0].id).toBe("title");
  });

  it("sums scores over query terms and reports matched terms", () => {
    const [hit] = search(index, "apple banana");
    expect(hit.id).toBe("d1");
    expect(hit.matched.sort()).toEqual(["apple", "banana"]);
  });

  it("finds accented text with an unaccented query, and the reverse", () => {
    const i = buildIndex([{ id: "eps", fields: { body: "École Polytechnique de Sousse" } }], {
      locale: "fr",
      fields: { body: 1 },
    });
    expect(search(i, "ecole")[0]?.id).toBe("eps");
    expect(search(i, "ÉCOLÉ")[0]?.id).toBe("eps");
  });

  it("prefix mode matches words still being typed", () => {
    const i = buildIndex(
      [
        { id: "ts", fields: { body: "TypeScript" } },
        { id: "docs", fields: { body: "documents checklist" } },
      ],
      { locale: "en", fields: { body: 1 } },
    );
    expect(search(i, "type")).toEqual([]);
    expect(search(i, "type", { prefix: true })[0]).toMatchObject({
      id: "ts",
      matched: ["typescript"],
    });
    // "do" is an English stopword, but as the last word it may be the start of "documents".
    expect(search(i, "do", { prefix: true })[0]?.id).toBe("docs");
  });

  it("ranks exact matches above prefix matches", () => {
    const i = buildIndex(
      [
        { id: "prefix", fields: { body: "reactive" } },
        { id: "exact", fields: { body: "react" } },
      ],
      { locale: "en", fields: { body: 1 } },
    );
    expect(search(i, "react", { prefix: true }).map((h) => h.id)).toEqual(["exact", "prefix"]);
  });

  it("returns nothing for empty or stopword-only queries", () => {
    expect(search(index, "")).toEqual([]);
    expect(search(index, "the of and")).toEqual([]);
  });

  it("survives a JSON round trip", () => {
    const copy = JSON.parse(JSON.stringify(index));
    expect(search(copy, "cherry")).toEqual(search(index, "cherry"));
  });

  it("respects the limit", () => {
    expect(search(index, "apple cherry", { limit: 1 })).toHaveLength(1);
  });
});

describe("highlight", () => {
  it("marks matched words, whatever their case or accents", () => {
    expect(highlight("Diplôme à l'École", ["ecole"], "fr")).toEqual([
      { text: "Diplôme à l'", match: false },
      { text: "École", match: true },
    ]);
  });

  it("returns the whole text unmarked when nothing matches", () => {
    expect(highlight("React Native", ["vue"], "en")).toEqual([
      { text: "React Native", match: false },
    ]);
  });

  it("matches plural forms through the stemmer", () => {
    const segments = highlight("Build artifacts", ["artifact"], "en");
    expect(segments.find((s) => s.match)?.text).toBe("artifacts");
  });
});

describe("excerpt", () => {
  const text =
    "Personal roadmap from Tunisian documents to visa, with deadlines and a checklist for every university.";

  it("returns a window around the first match, trimmed on word boundaries", () => {
    const out = excerpt(text, ["checklist"], "en", 20);
    expect(out).toMatch(/^….*checklist.*…$/);
    expect(out).not.toMatch(/^…\S*[a-z]-/);
  });

  it("returns null when nothing matches", () => {
    expect(excerpt(text, ["kotlin"], "en")).toBeNull();
  });
});
