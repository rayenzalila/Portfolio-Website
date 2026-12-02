import { describe, expect, it } from "vitest";
import { projects } from "@/data/projects";
import { search } from "@/lib/bm25";
import { buildSearch } from ".";

const top = (locale: "en" | "fr", query: string) => {
  const { docs, index } = buildSearch(locale);
  const hits = search(index, query, { prefix: true });
  return hits.map((h) => docs.find((d) => d.id === h.id)!);
};

describe("site search index", () => {
  it("covers sections, projects, project headings, skills and experience", () => {
    const { docs, index } = buildSearch("en");
    const kinds = new Set(docs.map((d) => d.id.split(":")[0]));
    expect([...kinds].sort()).toEqual(["experience", "heading", "project", "section", "skill"]);
    expect(docs.filter((d) => d.group === "projects")).toHaveLength(projects.length);
    expect(index.ids).toEqual(docs.map((d) => d.id));
  });

  it("ranks the project first for its name", () => {
    expect(top("en", "unilane")[0].id).toBe("project:unilane");
  });

  it("finds a skill by a partial name", () => {
    expect(top("en", "postgre")[0].id).toBe("skill:postgresql");
  });

  it("finds sections by everyday words, in both languages", () => {
    expect(top("en", "contact")[0].id).toBe("section:run");
    expect(top("fr", "compétences")[0].id).toBe("section:parse");
    expect(top("fr", "competences")[0].id).toBe("section:parse");
  });

  it("searches French content without accents", () => {
    const ids = top("fr", "ecole").map((d) => d.id);
    expect(ids).toContain("section:lex");
  });

  it("indexes project page headings with an anchor", () => {
    const heading = top("en", "unilane stack").find((d) => d.id === "heading:unilane:stack");
    expect(heading?.href).toEqual({ pathname: "/work/unilane", hash: "stack-label-unilane" });
  });
});
