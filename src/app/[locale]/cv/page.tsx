import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/ui/PrintButton";
import { branches, experience, type Experience } from "@/data/experience";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { stackTag } from "@/lib/stack";

async function resolveLocale(params: PageProps<"/[locale]/cv">["params"]): Promise<AppLocale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/cv">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "cv" });
  const tOg = await getTranslations({ locale, namespace: "og" });
  return pageMetadata({
    locale,
    path: "/cv",
    title: t("metaTitle"),
    description: t("metaDescription"),
    type: "profile",
    absoluteTitle: true,
    image: { path: `/${locale}/opengraph-image/card`, alt: tOg("homeAlt") },
  });
}

/** "2026-06" → "Jun 2026" / "juin 2026"; "2024" → "2024". */
function formatDate(value: string, locale: AppLocale): string {
  const [y, m] = value.split("-").map(Number);
  if (!m) return String(y);
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .replace(/\.$/, "");
}

/** Bare host + path for printed links: "linkedin.com/in/rayen-zalila". */
const bareUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * /[locale]/cv — a plain, printable CV built from src/data: a backup to the PDFs.
 * ATS-friendly on purpose: one column, real headings, plain text, links written out in full,
 * no icons or tables. IT roles first; leadership closes the page as one line per role.
 * Roles with experience.inCv = false (business development) are left out.
 * The print stylesheet (globals.css) hides the site chrome and forces black on white.
 */
export default async function CvPage({ params }: PageProps<"/[locale]/cv">) {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "cv" });
  const tLang = await getTranslations({ locale, namespace: "lex.languages" });

  const name = `${profile.firstName} ${profile.lastName}`;
  // French puts a (non-breaking) space before a colon.
  const colon = locale === "fr" ? " :" : ":";
  const site = bareUrl(siteUrl.toString());
  const roles = experience.filter((e) => e.kind === "work" && e.inCv);
  const leadership = experience.filter((e) => e.kind === "leadership" && e.inCv);
  const education = experience.filter((e) => e.kind === "education");
  const orgOf = (e: Experience) => branches.find((b) => b.id === e.branch)?.org ?? "";
  const period = (e: Experience) =>
    `${formatDate(e.start, locale)} – ${
      e.end
        ? `${formatDate(e.end, locale)}${e.endExpected ? ` (${t("expected")})` : ""}`
        : t("present")
    }`;

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 pt-10 pb-20 focus-visible:outline-none md:px-10 md:pt-14 print:max-w-none print:p-0"
    >
      {/* Toolbar: screen only. */}
      <div className="mx-auto mb-8 flex max-w-[860px] flex-wrap items-center justify-between gap-x-6 gap-y-3 font-mono text-label print:hidden">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link
            href="/"
            aria-label={t("backLabel")}
            className="group text-muted transition-colors hocus:text-fg"
          >
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block transition-transform duration-200 group-hocus:-translate-x-1"
            >
              ←
            </span>
            {t("back")}
          </Link>
          <span className="text-cm">{t("label")}</span>
        </div>
        <div className="flex items-center gap-2.5">
          {profile.cv.available && (
            <a
              href={profile.cv[locale]}
              download
              type="application/pdf"
              className="rounded-lg border border-line px-4 py-2.5 font-mono text-xs text-fg transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97] hocus:border-muted"
            >
              {t("pdf")}
            </a>
          )}
          <PrintButton label={t("print")} />
        </div>
      </div>

      <article className="rz-cv mx-auto max-w-[860px] rounded-2xl border border-line bg-surface px-6 py-10 text-[15px] leading-[1.55] text-fg-2 md:px-14 md:py-14 print:max-w-none print:rounded-none print:border-0 print:bg-transparent print:p-0">
        <header className="border-b border-line pb-6">
          <h1 className="font-display text-[clamp(34px,5vw,48px)] leading-[1.05] font-semibold text-fg [word-spacing:0.12em]">
            {name}
          </h1>
          <p className="mt-2 text-lg text-fg">{t("headline")}</p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[13px] text-muted">
            <li>
              {profile.location.city}, {t("country")}
            </li>
            <li>
              <a href={`mailto:${profile.contact.email}`} className="rz-link hocus:text-fg">
                {profile.contact.email}
              </a>
            </li>
            <li>
              <a href={profile.contact.linkedin} className="rz-link hocus:text-fg">
                {bareUrl(profile.contact.linkedin)}
              </a>
            </li>
            <li>
              <a href={profile.contact.github} className="rz-link hocus:text-fg">
                {bareUrl(profile.contact.github)}
              </a>
            </li>
            <li>
              <a href={siteUrl.toString()} className="rz-link hocus:text-fg">
                {site}
              </a>
            </li>
          </ul>
        </header>

        <CvSection title={t("headings.summary")}>
          <p>{t("summary")}</p>
        </CvSection>

        <CvSection title={t("headings.skills")}>
          <ul className="space-y-1">
            {skills.map((domain) => (
              <li key={domain.id}>
                <strong className="font-medium text-fg">
                  {locale === "fr" && domain.labelFr ? domain.labelFr : domain.label}
                  {colon}
                </strong>{" "}
                {domain.tools.map((tool) => stackTag(tool.id, locale).label).join(", ")}
              </li>
            ))}
          </ul>
        </CvSection>

        <CvSection title={t("headings.experience")}>
          {roles.map((e) => (
            <CvEntry
              key={e.id}
              title={`${e.role[locale]} — ${orgOf(e)}`}
              meta={`${period(e)}${e.partTime ? ` · ${t("partTime")}` : ""}`}
            >
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {e.diff.map((d) => (
                  <li key={d.text.en}>{capitalize(d.text[locale])}</li>
                ))}
              </ul>
            </CvEntry>
          ))}
        </CvSection>

        <CvSection title={t("headings.projects")}>
          {projects.map((p) => (
            <CvEntry key={p.slug} title={`${p.name} — ${p.role[locale]}`} meta={String(p.year)}>
              <p className="mt-1">{p.oneLiner[locale]}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {p.features[locale].map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="mt-1">
                <span className="text-fg">
                  {t("stack")}
                  {colon}
                </span>{" "}
                {p.stack.map((id) => stackTag(id, locale).label).join(", ")}
              </p>
              {p.links.live && (
                <p className="mt-1 font-mono text-[13px] text-muted">
                  <a href={p.links.live} className="rz-link hocus:text-fg">
                    {bareUrl(p.links.live)}
                  </a>
                </p>
              )}
            </CvEntry>
          ))}
        </CvSection>

        <CvSection title={t("headings.education")}>
          {education.map((e) => (
            <CvEntry
              key={e.id}
              title={`${profile.education.degree} — ${profile.education.school}`}
              meta={period(e)}
            >
              <p className="mt-1">
                {profile.location.city}, {t("country")}
              </p>
            </CvEntry>
          ))}
        </CvSection>

        <CvSection title={t("headings.languages")}>
          <p>
            {profile.languages
              .map((l) => `${capitalize(tLang(l.code))} (${t(`levels.${l.level}`)})`)
              .join(" · ")}
          </p>
        </CvSection>

        <CvSection title={t("headings.leadership")}>
          <ul className="space-y-1">
            {leadership.map((e) => (
              <li
                key={e.id}
                className="flex break-inside-avoid flex-wrap items-baseline justify-between gap-x-4"
              >
                <span>
                  <span className="font-medium text-fg">{e.role[locale]}</span>
                  {` — ${orgOf(e)}${e.scope ? `, ${e.scope[locale]}` : ""}`}
                </span>
                <span className="font-mono text-[13px] text-muted">{period(e)}</span>
              </li>
            ))}
          </ul>
        </CvSection>
      </article>
    </main>
  );
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

function CvSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-2.5 border-b border-line pb-1.5 font-mono text-[13px] font-medium tracking-[0.08em] text-fg uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

function CvEntry({
  title,
  meta,
  children,
}: {
  title: string;
  meta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-3 break-inside-avoid first:mt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-medium text-fg">{title}</h3>
        <p className="font-mono text-[13px] text-muted">{meta}</p>
      </div>
      {children}
    </div>
  );
}
