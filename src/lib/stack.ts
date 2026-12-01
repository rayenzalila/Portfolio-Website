import { skills } from "@/data/skills";

/**
 * Stack tags take a syntax colour that means something (CLAUDE.md: syntax colours only with
 * meaning). The colour comes from the tool's domain in skills.ts, like a token type:
 *   fn  → client side (frontend, mobile)
 *   kw  → server side (backend, data)
 *   str → scripting
 *   num → the language itself (TypeScript), which spans both sides
 */
export type StackToken = "fn" | "kw" | "str" | "num" | "cm";

const DOMAIN_TOKEN: Record<string, StackToken> = {
  frontend: "fn",
  mobile: "fn",
  backend: "kw",
  data: "kw",
  scripting: "str",
  quality: "cm",
};

const TOOL_TOKEN: Record<string, StackToken> = {
  typescript: "num",
};

/** Literal class names so Tailwind sees them. Plain module: usable from server components. */
export const TOKEN_CLASS: Record<StackToken, string> = {
  fn: "text-fn",
  kw: "text-kw",
  str: "text-str",
  num: "text-num",
  cm: "text-cm",
};

export type StackTag = { id: string; label: string; token: StackToken };

const tagsById = new Map<string, { domain: string; label: string; labelFr?: string }>(
  skills.flatMap((d) =>
    d.tools.map((t) => [t.id, { domain: d.id, label: t.label, labelFr: t.labelFr }] as const),
  ),
);

/** Tool id → label + colour token, in the given locale. Unknown ids throw (zod checks them). */
export function stackTag(id: string, locale: "en" | "fr"): StackTag {
  const tool = tagsById.get(id);
  if (!tool) throw new Error(`Unknown stack id: ${id}`);
  return {
    id,
    label: (locale === "fr" && tool.labelFr) || tool.label,
    token: TOOL_TOKEN[id] ?? DOMAIN_TOKEN[tool.domain] ?? "cm",
  };
}
