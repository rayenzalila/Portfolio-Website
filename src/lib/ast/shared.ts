/**
 * The client-safe half of lib/ast: types, label metrics and pure helpers. Kept apart from
 * index.ts (which builds the tree with d3-hierarchy, zod and the data files) so the skills
 * tree component doesn't ship those to the browser.
 */

export type Locale = "en" | "fr";
export type AstKind = "program" | "domain" | "tool";

export type AstNode = {
  id: string;
  kind: AstKind;
  label: string;
  parentId: string | null;
  /** Index among its siblings. */
  index: number;
  siblings: number;
  /** Box centre x / top y / size, in viewBox units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Slugs of the projects that use it. */
  usedIn: string[];
};

export type AstEdge = {
  /** `${parent}>${child}` */
  id: string;
  from: string;
  to: string;
  depth: 1 | 2;
  /** SVG path in viewBox units. */
  d: string;
};

export type Ast = {
  width: number;
  height: number;
  nodes: AstNode[];
  edges: AstEdge[];
};

/** Geist Mono advance width is 0.6em, so label widths are exact without measuring the DOM. */
export const MONO_ADVANCE = 0.6;
export const FONT = { label: 12, type: 9.5 } as const;
export const TYPE_LABEL = { program: "PROGRAM", domain: "MODULE" } as const;

export const textW = (s: string, size: number) => s.length * size * MONO_ADVANCE;

/** Ids from a node up to the root, node first. */
export function pathToRoot(ast: Ast, id: string): string[] {
  const byId = new Map(ast.nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  for (let n = byId.get(id); n; n = n.parentId ? byId.get(n.parentId) : undefined) out.push(n.id);
  return out;
}
