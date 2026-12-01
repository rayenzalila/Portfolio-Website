import { getLocale, getTranslations } from "next-intl/server";
import { projectPattern, projects } from "@/data/projects";
import { stackTag } from "@/lib/stack";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { ArtifactBoard } from "./ArtifactBoard";
import type { ArtifactView, Target } from "./types";

/** How a target reads in the build header: the platforms it ships to. */
const TARGET_CODE: Record<Target, string> = {
  web: "web",
  mobile: "android/ios",
  data: "data",
};

/**
 * 03 · Compile — projects as build artifacts. Server component: every string is resolved here
 * for the current locale, so the cards are server-rendered and readable without JS.
 * <ArtifactBoard> adds the filters, layout animations, hover previews and the build sequence.
 */
export async function Compile() {
  const t = await getTranslations();
  const locale = (await getLocale()) === "fr" ? "fr" : "en";

  const artifacts: ArtifactView[] = projects.map((p) => ({
    slug: p.slug,
    name: p.name,
    monogram: p.monogram,
    oneLiner: p.oneLiner[locale],
    roleShort: p.roleShort[locale],
    year: p.year,
    status: p.status,
    statusLabel: t(`projects.status.${p.status}`),
    targets: p.targets,
    targetCode: p.targets.map((x) => TARGET_CODE[x]).join(" · "),
    typeLabel: p.targets.map((x) => t(`compile.filters.${x}`)).join(" · "),
    stack: p.stack.map((id) => stackTag(id, locale)),
    featured: p.featured,
    pattern: projectPattern(p.slug),
    images: p.images.map((img) => ({ ...img, alt: img.alt[locale] })),
    loop: p.loop,
  }));

  return (
    <SectionShell stage={STAGES[3]} className="border-t border-line">
      <ArtifactBoard artifacts={artifacts} title={t("compile.title")} />
    </SectionShell>
  );
}
