import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Ast } from "@/lib/ast/shared";
import { projectHref, type ProjectRef } from "./types";

/**
 * Visually hidden twin of the SVG tree: a plain nested list (domain → tool → projects) with
 * real links, so screen readers get the whole tree without relying on SVG ARIA support.
 */
export async function SkillsList({ ast, refs }: { ast: Ast; refs: Record<string, ProjectRef> }) {
  const t = await getTranslations("parse");
  const domains = ast.nodes.filter((n) => n.kind === "domain");

  return (
    <div className="sr-only">
      <h3>{t("listLabel")}</h3>
      <ul>
        {domains.map((d) => (
          <li key={d.id}>
            {d.label}
            <ul>
              {ast.nodes
                .filter((n) => n.parentId === d.id)
                .map((tool) => (
                  <li key={tool.id}>
                    {tool.label}: {t("usedIn", { count: tool.usedIn.length })}
                    {tool.usedIn.length > 0 && (
                      <ul>
                        {tool.usedIn.map((slug) => (
                          <li key={slug}>
                            <Link href={projectHref(slug)} prefetch tabIndex={-1}>
                              {refs[slug].name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
