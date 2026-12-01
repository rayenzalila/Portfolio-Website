import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TYPE_LABEL, type Ast } from "@/lib/ast";
import { projectHref, type ProjectRef } from "./types";

const summaryBase =
  "flex cursor-pointer list-none items-center gap-2 rounded-md py-2 [&::-webkit-details-marker]:hidden";

/** Rotates when its own <details> opens (literal classes so Tailwind sees them). */
const CHEVRON = {
  d: "group-open/d:rotate-90",
  t: "group-open/t:rotate-90",
} as const;

function Chevron({ group }: { group: keyof typeof CHEVRON }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block w-3 text-cm transition-transform duration-200 ${CHEVRON[group]}`}
    >
      ›
    </span>
  );
}

/**
 * Below 1024px: the same tree as an indented file explorer. Native <details>, so it opens and
 * closes without JavaScript and is announced as expandable by screen readers. Domains start
 * open (the content is the point); a tool opens to show its "used in" projects.
 */
export async function SkillsExplorer({
  ast,
  refs,
}: {
  ast: Ast;
  refs: Record<string, ProjectRef>;
}) {
  const t = await getTranslations("parse");
  const root = ast.nodes.find((n) => n.kind === "program")!;
  const childrenOf = (id: string) => ast.nodes.filter((n) => n.parentId === id);

  return (
    <div className="rounded-xl border border-line bg-surface p-4 font-mono text-[13px]">
      <p className="mb-2 flex items-baseline gap-2">
        <span className="text-[10px] tracking-[0.08em] text-cm">{TYPE_LABEL.program}</span>
        <span className="text-fg">{root.label}</span>
      </p>
      <ul className="ml-1.5 border-l border-line pl-3">
        {childrenOf(root.id).map((d) => {
          const tools = childrenOf(d.id);
          return (
            <li key={d.id}>
              <details open className="group/d">
                <summary className={summaryBase}>
                  <Chevron group="d" />
                  <span className="text-kw">{d.label}/</span>
                  <span className="text-[11px] text-cm">{tools.length}</span>
                </summary>
                <ul className="mb-1 ml-1.5 border-l border-line pl-3">
                  {tools.map((tool) => (
                    <li key={tool.id}>
                      {tool.usedIn.length > 0 ? (
                        <details className="group/t">
                          <summary className={`${summaryBase} py-1.5 text-fg-2`}>
                            <Chevron group="t" />
                            <span className="group-open/t:text-signal-fg">{tool.label}</span>
                            <span className="ml-auto text-[11px] text-cm">
                              {tool.usedIn.length}
                            </span>
                          </summary>
                          <div className="mb-2 ml-5">
                            <p className="mb-1.5 text-[11px] text-cm">
                              {t("usedIn", { count: tool.usedIn.length })}
                            </p>
                            <ul className="space-y-1.5">
                              {tool.usedIn.map((slug) => (
                                <li key={slug}>
                                  <Link
                                    href={projectHref(slug)}
                                    className="block rounded-lg border border-line px-3 py-2 font-sans text-sm text-fg transition-colors hover:border-signal"
                                  >
                                    {refs[slug].name} <span aria-hidden="true">→</span>
                                    <span className="mt-0.5 block font-mono text-[11px] text-muted">
                                      {refs[slug].meta}
                                    </span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </details>
                      ) : (
                        <p className="flex items-center gap-2 py-1.5 text-fg-2">
                          <span aria-hidden="true" className="inline-block w-3 text-cm">
                            ·
                          </span>
                          {tool.label}
                          <span className="sr-only">: {t("usedIn", { count: 0 })}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
