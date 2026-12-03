import type { Ast } from "./shared";

export type NavKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight" | "Home" | "End";

/**
 * Arrow-key movement through the drawn tree, matching what the eye sees:
 * ↓/↑ go down/up a column (program → domain → its tools), ←/→ move to the neighbouring
 * column at the same row, Home/End jump to the first/last sibling.
 * Returns the id to focus, or null when there is nowhere to go.
 */
export function navigate(ast: Ast, id: string, key: NavKey): string | null {
  const byId = new Map(ast.nodes.map((n) => [n.id, n]));
  const node = byId.get(id);
  if (!node) return null;
  const childrenOf = (pid: string) => ast.nodes.filter((n) => n.parentId === pid);
  const siblings = node.parentId ? childrenOf(node.parentId) : [node];

  switch (key) {
    case "ArrowDown":
      if (node.kind === "tool") return siblings[node.index + 1]?.id ?? null;
      return childrenOf(node.id)[0]?.id ?? null;
    case "ArrowUp":
      if (node.kind === "tool" && node.index > 0) return siblings[node.index - 1].id;
      return node.parentId;
    case "ArrowLeft":
    case "ArrowRight": {
      const step = key === "ArrowLeft" ? -1 : 1;
      if (node.kind === "domain") return siblings[node.index + step]?.id ?? null;
      if (node.kind !== "tool") return null;
      const domain = byId.get(node.parentId!)!;
      const domains = childrenOf(domain.parentId!);
      const next = domains[domain.index + step];
      if (!next) return null;
      const tools = childrenOf(next.id);
      return tools[Math.min(node.index, tools.length - 1)].id;
    }
    case "Home":
      return siblings[0].id;
    case "End":
      return siblings[siblings.length - 1].id;
  }
}
