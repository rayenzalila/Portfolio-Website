import type { Metadata } from "next";
import { hasLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Magnetic } from "@/components/motion/Magnetic";
import { Gallery } from "@/components/sections/work/Gallery";
import { getProject, nextProject, projectPattern, projects } from "@/data/projects";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { stackTag, TOKEN_CLASS } from "@/lib/stack";
import { JsonLd } from "@/components/ui/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { projectGraph } from "@/lib/seo/structuredData";

/** Every slug, prerendered for each locale (the [locale] layout supplies en and fr). */
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

async function resolve(params: PageProps<"/[locale]/work/[slug]">["params"]) {
  const { locale, slug } = await params;
  const project = getProject(slug);
  if (!project || !hasLocale(routing.locales, locale)) notFound();
  return { project, locale: locale as AppLocale };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/work/[slug]">): Promise<Metadata> {
  const { project, locale } = await resolve(params);
  const t = await getTranslations({ locale, namespace: "work" });
  const tOg = await getTranslations({ locale, namespace: "og" });
  return pageMetadata({
    locale,
    path: `/work/${project.slug}`,
    title: t("metaTitle", { name: project.name }),
    description: project.oneLiner[locale],
    type: "article",
    absoluteTitle: true,
    image: {
      path: `/${locale}/work/${project.slug}/opengraph-image/card`,
      alt: tOg("workAlt", { name: project.name }),
    },
  });
}

const LINK_KINDS = ["live", "repo"] as const;

/**
 * /[locale]/work/[slug] — one build artifact, short and visual (CLAUDE.md):
 * title + pitch → facts → gallery → what it does → stack → links → next artifact.
 *
 * Partial Prefetching: the shell (<main>) doesn't depend on the URL, so it's shared by every
 * project link; the artifact reads `params` inside <Suspense>. Every slug × locale is still
 * prerendered in full (generateStaticParams), and links to it use prefetch={true}, so the
 * fallback only shows on a slow, un-prefetched navigation.
 */
export default function WorkPage({ params }: PageProps<"/[locale]/work/[slug]">) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 focus-visible:outline-none md:px-10"
    >
      <Suspense fallback={<ArtifactLinking />}>
        <Artifact params={params} />
      </Suspense>
    </main>
  );
}

const SKEL = "rounded-[3px] bg-surface-2";

/**
 * Loading state: the page's outline as skeleton lines (title, pitch, facts, gallery), with a
 * caret "typing" the pitch. Same layout as the real page, so nothing jumps when it arrives.
 */
function ArtifactLinking() {
  const t = useTranslations("work");
  return (
    <div className="min-h-[80svh] pt-10 pb-20 md:pt-14">
      <p role="status" className="mb-10 font-mono text-label text-cm md:mb-14">
        {t("linking")}
      </p>
      <div aria-hidden="true">
        <div className={cn(SKEL, "h-[clamp(48px,9vw,128px)] w-[min(70%,640px)]")} />
        <div className="rz-skel relative mt-8 max-w-[48ch] md:mt-10">
          <div className="flex flex-col gap-[18px]">
            <div className={cn(SKEL, "rz-skel-line h-2.5 w-[92%]")} />
            <div className={cn(SKEL, "rz-skel-line h-2.5 w-[76%]")} />
            <div className={cn(SKEL, "rz-skel-line h-2.5 w-[48%]")} />
          </div>
          <span className="rz-skel-caret absolute -top-1.5 left-0 h-[22px] w-0.5 bg-signal" />
        </div>
        <div className="mt-12 grid grid-cols-2 gap-6 border-y border-line py-5 md:mt-16 md:grid-cols-4">
          {[40, 70, 55, 45].map((w) => (
            <div key={w} className="flex flex-col gap-2.5">
              <div className={cn(SKEL, "h-2 w-10")} />
              <div className={cn(SKEL, "h-2.5")} style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-14 aspect-[16/9] w-full rounded-[14px] border border-line bg-surface md:mt-20" />
      </div>
    </div>
  );
}

async function Artifact({ params }: Pick<PageProps<"/[locale]/work/[slug]">, "params">) {
  const { project, locale } = await resolve(params);
  const t = await getTranslations();
  const next = nextProject(project.slug);

  const building = project.status === "in-build";
  const facts = [
    { key: "year", value: String(project.year) },
    { key: "role", value: project.role[locale] },
    {
      key: "type",
      value: project.targets.map((x) => t(`compile.filters.${x}`)).join(" · "),
    },
    {
      key: "status",
      value: (
        <span className={building ? "text-num" : "text-str"}>
          <span aria-hidden="true">{building ? "◐" : "✓"} </span>
          {t(`projects.status.${project.status}`)}
        </span>
      ),
    },
  ] as const;

  const links = LINK_KINDS.flatMap((kind) => {
    const href = project.links[kind];
    return href ? [{ kind, href }] : [];
  });
  const stack = project.stack.map((id) => stackTag(id, locale));
  const features = project.features[locale];

  return (
    <article className="pt-10 pb-20 md:pt-14">
      <JsonLd data={projectGraph(project, locale)} />
      {/* ── Title + pitch ── */}
      <header>
        <div className="mb-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 font-mono text-label md:mb-14">
          <Link
            href={{ pathname: "/", hash: "compile" }}
            aria-label={t("work.backLabel")}
            className="group text-muted transition-colors hocus:text-fg"
          >
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block transition-transform duration-200 group-hocus:-translate-x-1"
            >
              ←
            </span>
            {t("work.back")}
          </Link>
          <span className="text-cm">
            {`// 03 — ${t("stages.compile")}`}
            <span aria-hidden="true">{"  ·  "}</span>
            {t("work.artifact", { slug: project.slug })}
          </span>
        </div>

        <h1 className="font-display text-[clamp(56px,11vw,152px)] leading-[0.92] font-semibold tracking-[-0.03em] text-balance">
          {project.name}
          <span aria-hidden="true" className="text-signal">
            .
          </span>
        </h1>
        <p className="mt-6 max-w-[48ch] text-[clamp(18px,2vw,23px)] leading-[1.45] text-fg-2 md:mt-8">
          {project.oneLiner[locale]}
        </p>
        {project.context && (
          <p className="mt-3 font-mono text-label text-cm">
            {`// ${project.context[locale].toLowerCase()}`}
          </p>
        )}
      </header>

      {/* ── Facts row ── */}
      <dl
        aria-label={t("work.factsLabel")}
        className="mt-12 grid grid-cols-2 border-y border-line md:mt-16 md:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1fr)]"
      >
        {facts.map((fact, i) => (
          <div
            key={fact.key}
            className={cn(
              "flex flex-col gap-1.5 py-4 pr-4 md:py-5 md:pr-10",
              i % 2 === 1 && "border-l border-line pl-4",
              i >= 2 && "border-t border-line md:border-t-0",
              i > 0 && "md:border-l md:pl-6",
            )}
          >
            <dt className="font-mono text-micro text-cm">{t(`work.facts.${fact.key}`)}</dt>
            <dd className="font-mono text-sm text-fg">{fact.value}</dd>
          </div>
        ))}
      </dl>

      {/* ── Gallery ── */}
      <section aria-label={t("work.galleryLabel")} className="mt-14 md:mt-20">
        <Gallery
          images={project.images.map((img) => ({ ...img, alt: img.alt[locale] }))}
          name={project.name}
          monogram={project.monogram}
          pattern={projectPattern(project.slug)}
        />
      </section>

      {/* ── What it does · stack · links ── */}
      <div className="mt-16 grid gap-14 md:mt-24 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-20">
        <section aria-labelledby={`features-label-${project.slug}`}>
          <h2 id={`features-label-${project.slug}`} className="mb-4 font-mono text-label text-cm">
            {t("work.features")}
          </h2>
          <ol className="border-t border-line">
            {features.map((feature, i) => (
              <li
                key={feature}
                className="grid grid-cols-[40px_minmax(0,1fr)] items-baseline border-b border-line py-4 md:py-5"
              >
                <span aria-hidden="true" className="font-mono text-xs text-cm tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[17px] leading-[1.5] text-fg md:text-lg">{feature}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-col gap-12">
          <section aria-labelledby={`stack-label-${project.slug}`}>
            <h2 id={`stack-label-${project.slug}`} className="mb-4 font-mono text-label text-cm">
              {t("work.stack")}
            </h2>
            <ul className="flex flex-wrap gap-2 font-mono text-label">
              {stack.map((tag) => (
                <li
                  key={tag.id}
                  className={cn(
                    "rounded-md border border-line bg-surface px-2.5 py-1.5",
                    TOKEN_CLASS[tag.token],
                  )}
                >
                  {tag.label}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby={`links-label-${project.slug}`}>
            <h2 id={`links-label-${project.slug}`} className="mb-4 font-mono text-label text-cm">
              {t("work.links")}
            </h2>
            {links.length > 0 ? (
              <ul className="flex flex-wrap gap-2.5">
                {links.map(({ kind, href }, i) => {
                  const link = (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "group inline-flex items-center gap-2 rounded-lg px-4 py-3 font-mono text-xs font-medium transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97]",
                        i === 0
                          ? "bg-signal text-on-signal hocus:opacity-90"
                          : "border border-line text-fg hocus:border-muted",
                      )}
                    >
                      {t(`work.link.${kind}`)}
                      <span
                        aria-hidden="true"
                        className="inline-block transition-transform duration-200 group-hocus:translate-x-0.5 group-hocus:-translate-y-0.5"
                      >
                        ↗
                      </span>
                    </a>
                  );
                  return <li key={kind}>{i === 0 ? <Magnetic>{link}</Magnetic> : link}</li>;
                })}
              </ul>
            ) : (
              <p className="font-mono text-label text-muted">
                {t(`work.noLinks.${building ? "in-build" : "private"}`)}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* ── Next artifact · back to work ── */}
      <nav
        aria-label={t("compile.title")}
        className="mt-20 grid gap-8 border-t border-line pt-10 md:mt-28 md:grid-cols-[minmax(0,1fr)_auto] md:items-end"
      >
        <Link
          href={`/work/${next.slug}`}
          prefetch
          className="group block max-w-[640px] rounded-[14px] outline-offset-8"
        >
          <span className="font-mono text-label text-cm">
            {t("work.next")}{" "}
            <span
              aria-hidden="true"
              className="inline-block text-signal-fg transition-transform duration-200 group-hocus:translate-x-1"
            >
              →
            </span>
          </span>
          <span className="mt-2 block font-display text-[clamp(36px,6vw,64px)] leading-[1] font-semibold tracking-[-0.02em] transition-colors group-hocus:text-signal-fg">
            {next.name}
          </span>
          <span className="mt-3 block text-[15px] leading-[1.55] text-fg-2">
            {next.oneLiner[locale]}
          </span>
        </Link>
        <Link
          href={{ pathname: "/", hash: "compile" }}
          className="group self-end font-mono text-label text-muted transition-colors hocus:text-fg"
        >
          <span
            aria-hidden="true"
            className="mr-1.5 inline-block transition-transform duration-200 group-hocus:-translate-x-1"
          >
            ←
          </span>
          {t("work.backToWork")}
        </Link>
      </nav>
    </article>
  );
}
