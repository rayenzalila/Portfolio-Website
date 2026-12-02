import { getTranslations } from "next-intl/server";
import { getProject, projects } from "@/data/projects";
import { routing } from "@/i18n/routing";
import { OG_SIZE, renderOgCard, zlIdent, zlString } from "@/lib/seo/og";
import { stackTag } from "@/lib/stack";
import { toLocale } from "@/lib/seo";

/** Share card for a project page: the artifact written as zl, then its name and pitch. */
export const size = OG_SIZE;
export const contentType = "image/png";

type Params = { locale: string; slug: string };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => projects.map((p) => ({ locale, slug: p.slug })));
}

export async function generateImageMetadata({ params }: { params: Params | Promise<Params> }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "og" });
  const project = getProject(slug);
  return [
    { id: "card", alt: t("workAlt", { name: project?.name ?? slug }), size: OG_SIZE, contentType },
  ];
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  const project = getProject(slug) ?? projects[0];
  const t = await getTranslations({ locale });
  const building = project.status === "in-build";

  const source = [
    `// artifacts/${project.slug} · ${project.roleShort[locale]}`,
    `let ${zlIdent(project.slug)} = artifact {`,
    `  year:    ${project.year},`,
    `  stack:   [${project.stack
      .slice(0, 3)
      .map((id) => zlString(stackTag(id, locale).label))
      .join(", ")}],`,
    `  status:  ${zlString(t(`projects.status.${project.status}`))},`,
    `}`,
    `build(${zlIdent(project.slug)})`,
  ].join("\n");

  return renderOgCard({
    tab: `${project.slug}.artifact`,
    stage: `// 03 — ${t("stages.compile")}`,
    source,
    title: project.name,
    subtitle: project.oneLiner[locale],
    status: t("status.open"),
    build: building ? t("og.building") : t("og.build"),
    building,
  });
}
