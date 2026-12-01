import { describe, expect, it } from "vitest";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
import { defaultTool, getAst, pathToRoot } from "./index";
import { navigate } from "./navigate";

const ast = getAst("en");
const node = (id: string) => ast.nodes.find((n) => n.id === id)!;

describe("getAst", () => {
  it("has one program, the six domains in data order, and only in-tree tools", () => {
    expect(ast.nodes.filter((n) => n.kind === "program")).toHaveLength(1);
    expect(ast.nodes.filter((n) => n.kind === "domain").map((n) => n.id)).toEqual(
      skills.map((d) => d.id),
    );
    expect(ast.nodes.some((n) => n.id === "vite")).toBe(false);
    expect(ast.edges).toHaveLength(ast.nodes.length - 1);
  });

  it("derives usedIn from project stacks, with real slugs only", () => {
    const slugs = new Set(projects.map((p) => p.slug));
    for (const n of ast.nodes) for (const s of n.usedIn) expect(slugs.has(s)).toBe(true);
    expect(node("supabase").usedIn).toEqual(["freeness"]);
    expect(node("oracle").usedIn).toEqual([]);
  });

  it("stacks tools in their domain column, inside the viewBox", () => {
    expect(node("nextjs").x).toBe(node("frontend").x);
    expect(node("nextjs").y).toBeGreaterThan(node("react").y);
    for (const n of ast.nodes) {
      expect(n.x - n.w / 2).toBeGreaterThanOrEqual(0);
      expect(n.x + n.w / 2).toBeLessThanOrEqual(ast.width);
    }
  });

  it("localises labels", () => {
    expect(getAst("fr").nodes.find((n) => n.id === "software-testing")!.label).toBe(
      "Tests logiciels",
    );
  });
});

describe("helpers", () => {
  it("walks to the root", () => {
    expect(pathToRoot(ast, "supabase")).toEqual(["supabase", "backend", "program"]);
  });
  it("defaults to the most-used tool", () => {
    expect(node(defaultTool(ast)).usedIn.length).toBe(
      Math.max(...ast.nodes.map((n) => n.usedIn.length)),
    );
  });
});

describe("navigate", () => {
  it("moves down and up columns", () => {
    expect(navigate(ast, "program", "ArrowDown")).toBe("frontend");
    expect(navigate(ast, "frontend", "ArrowDown")).toBe("react");
    expect(navigate(ast, "react", "ArrowDown")).toBe("nextjs");
    expect(navigate(ast, "react", "ArrowUp")).toBe("frontend");
    expect(navigate(ast, "frontend", "ArrowUp")).toBe("program");
    expect(navigate(ast, "program", "ArrowUp")).toBeNull();
  });
  it("moves across columns, clamping the row", () => {
    expect(navigate(ast, "tailwind", "ArrowRight")).toBe("expo"); // row 3 → mobile has 2
    expect(navigate(ast, "frontend", "ArrowLeft")).toBeNull();
    expect(navigate(ast, "mobile", "ArrowRight")).toBe("backend");
  });
  it("jumps with Home/End", () => {
    expect(navigate(ast, "nextjs", "End")).toBe("tailwind");
    expect(navigate(ast, "backend", "Home")).toBe("frontend");
  });
});
