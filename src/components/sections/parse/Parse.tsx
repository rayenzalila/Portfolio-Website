import { getLocale, getTranslations } from "next-intl/server";
import { projects } from "@/data/projects";
import { getAst, defaultTool } from "@/lib/ast";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { SkillsExplorer } from "./SkillsExplorer";
import { SkillsList } from "./SkillsList";
import { SyntaxTree } from "./SyntaxTree";
import type { ProjectRef } from "./types";

/**
 * 02 · Parse — the stack as an Abstract Syntax Tree, generated from src/data.
 * ≥1024px: SVG tree + "used in" panel (with a visually hidden list for screen readers).
 * Below: the same data as a collapsible file-explorer tree. Both are server-rendered.
 */
export async function Parse() {
  const t = await getTranslations();
  const locale = (await getLocale()) === "fr" ? "fr" : "en";
  const ast = getAst(locale);

  const refs: Record<string, ProjectRef> = Object.fromEntries(
    projects.map((p) => [
      p.slug,
      {
        slug: p.slug,
        name: p.name,
        meta: [p.year, t(`projects.status.${p.status}`), p.targets.join(" / ")].join(" · "),
      },
    ]),
  );

  return (
    <SectionShell stage={STAGES[2]} className="border-t border-line">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display text-[clamp(44px,12vw,56px)] leading-[1.05] font-semibold tracking-[-0.01em]">
          {t("parse.title")}
        </h2>
        <p className="font-mono text-xs text-muted">
          <span className="hidden lg:inline">{t("parse.hint")}</span>
          <span className="lg:hidden">{t("parse.hintTouch")}</span>
        </p>
      </div>

      <div className="hidden lg:block">
        <SkillsList ast={ast} refs={refs} />
        <SyntaxTree ast={ast} refs={refs} initialTool={defaultTool(ast)} />
      </div>
      <div className="lg:hidden">
        <SkillsExplorer ast={ast} refs={refs} />
      </div>
    </SectionShell>
  );
}
