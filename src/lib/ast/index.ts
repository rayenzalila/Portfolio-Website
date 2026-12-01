import { hierarchy, tree, type HierarchyNode } from "d3-hierarchy";
import { z } from "zod";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";

/**
 * The skills tree of 02 · Parse, as data: Program → domains → tools, each tool carrying the
 * project slugs that use it. Built from src/data (skills.ts + projects.ts `stack`), so the
 * "used in" links can never drift from the project list.
 *
 * Layout: d3-hierarchy's tidy tree places the program and its domains; tools are then stacked
 * under their domain like the mockup (a 20-leaf horizontal row wouldn't fit 900px). React
 * renders the SVG from these coordinates — d3 never touches the DOM.
 */

export type Locale = "en" | "fr";
export type AstKind = "program" | "domain" | "tool";

/** Every slug in projects.ts. `usedIn` may only contain these (checked at build time). */
const projectSlugs = projects.map((p) => p.slug) as [string, ...string[]];
const SlugSchema = z.enum(projectSlugs);

const AstNodeSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["program", "domain", "tool"]),
  label: z.string().min(1),
  parentId: z.string().nullable(),
  /** Index among its siblings. */
  index: z.number().int().min(0),
  siblings: z.number().int().min(1),
  /** Box centre x / top y / size, in viewBox units. */
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
  usedIn: z.array(SlugSchema),
});

export type AstNode = z.infer<typeof AstNodeSchema>;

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

/* ── Geometry (viewBox units ≈ CSS px: the tree is drawn ~900px wide on desktop) ── */
export const AST_WIDTH = 900;
const ROOT_H = 40;
const BUS_Y = 68; // horizontal "bus" the domain edges branch from (mockup)
const DOMAIN_Y = 90;
const DOMAIN_H = 32;
const TOOL_Y = DOMAIN_Y + DOMAIN_H + 16;
const TOOL_H = 22;
const TOOL_STEP = 27;
/** Geist Mono advance width is 0.6em, so label widths are exact without measuring the DOM. */
const MONO_ADVANCE = 0.6;
export const FONT = { label: 12, type: 9.5 } as const;
export const TYPE_LABEL = { program: "PROGRAM", domain: "MODULE" } as const;

export const textW = (s: string, size: number) => s.length * size * MONO_ADVANCE;

type Datum = { id: string; label: string; kind: AstKind; children?: Datum[] };

function build(locale: Locale): Ast {
  const pick = (o: { label: string; labelFr?: string }) =>
    locale === "fr" ? (o.labelFr ?? o.label) : o.label;

  const data: Datum = {
    id: "program",
    label: "rayen",
    kind: "program",
    children: skills.map((d) => ({
      id: d.id,
      label: pick(d),
      kind: "domain",
      children: d.tools
        .filter((t) => t.inTree)
        .map((t) => ({ id: t.id, label: pick(t), kind: "tool" })),
    })),
  };

  const root = hierarchy(data);
  const columns = root.children?.length ?? 1;
  const colW = AST_WIDTH / columns;

  // Tidy tree for depths 0–1 only (tools are stacked below; see header comment).
  const top = hierarchy(data, (d) => (d.kind === "program" ? d.children : undefined));
  tree<Datum>()
    .nodeSize([colW, DOMAIN_Y])
    .separation(() => 1)(top);
  const xOf = new Map(top.descendants().map((n) => [n.data.id, (n.x ?? 0) + AST_WIDTH / 2]));

  const nodes: AstNode[] = [];
  const edges: AstEdge[] = [];

  const sizeOf = (n: HierarchyNode<Datum>) => {
    const { kind, label } = n.data;
    if (kind === "tool") return { w: textW(label, FONT.label) + 14, h: TOOL_H };
    const typeW = textW(TYPE_LABEL[kind], FONT.type) + 6;
    return {
      w: typeW + textW(label, FONT.label) + (kind === "program" ? 36 : 18),
      h: kind === "program" ? ROOT_H : DOMAIN_H,
    };
  };

  for (const n of root.descendants()) {
    const { id, kind, label } = n.data;
    const parent = n.parent;
    const index = parent ? parent.children!.indexOf(n) : 0;
    const x = kind === "tool" ? xOf.get(parent!.data.id)! : xOf.get(id)!;
    const y = kind === "program" ? 0 : kind === "domain" ? DOMAIN_Y : TOOL_Y + index * TOOL_STEP;
    const { w, h } = sizeOf(n);
    nodes.push({
      id,
      kind,
      label,
      parentId: parent?.data.id ?? null,
      index,
      siblings: parent?.children?.length ?? 1,
      x,
      y,
      w,
      h,
      usedIn:
        kind === "tool" ? projects.filter((p) => p.stack.includes(id)).map((p) => p.slug) : [],
    });

    if (parent) {
      const px = xOf.get(parent.data.id)!;
      const d =
        kind === "domain"
          ? `M${px},${ROOT_H} V${BUS_Y} H${x} V${DOMAIN_Y}` // elbow through the bus
          : `M${x},${DOMAIN_Y + DOMAIN_H} V${y}`; // straight down the domain's column
      edges.push({
        id: `${parent.data.id}>${id}`,
        from: parent.data.id,
        to: id,
        depth: n.depth as 1 | 2,
        d,
      });
    }
  }

  const height = Math.max(...nodes.map((n) => n.y + n.h)) + 4;
  const ast: Ast = { width: AST_WIDTH, height, nodes: z.array(AstNodeSchema).parse(nodes), edges };

  for (const n of ast.nodes) {
    if (n.kind === "tool" && n.w > colW - 8) {
      throw new Error(
        `skills tree: "${n.label}" is too wide for its column (${n.w} > ${colW - 8})`,
      );
    }
  }
  return ast;
}

const cache = new Map<Locale, Ast>();
/** The laid-out tree for a locale (labels, hence widths, differ per language). */
export function getAst(locale: Locale): Ast {
  let ast = cache.get(locale);
  if (!ast) cache.set(locale, (ast = build(locale)));
  return ast;
}

/** Ids from a node up to the root, node first. */
export function pathToRoot(ast: Ast, id: string): string[] {
  const byId = new Map(ast.nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  for (let n = byId.get(id); n; n = n.parentId ? byId.get(n.parentId) : undefined) out.push(n.id);
  return out;
}

/** The tool used by the most projects (first in data order on ties): the panel's default. */
export function defaultTool(ast: Ast): string {
  const tools = ast.nodes.filter((n) => n.kind === "tool");
  return tools.reduce((best, n) => (n.usedIn.length > best.usedIn.length ? n : best)).id;
}
