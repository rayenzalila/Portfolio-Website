import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CvSheet } from "@/components/cv/CvSheet";
import { PrintButton } from "@/components/ui/PrintButton";
import { cv, CV_LANGS, isCvLang, type CvLang } from "@/data/cv";
import { profile } from "@/data/profile";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { pageMetadata } from "@/lib/seo";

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

/**
 * /[locale]/cv — the CV as a sheet of paper, same content as the PDFs (src/data/cv.ts).
 *
 * The CV has its own language, independent from the site's: `?lang=fr` on /en/cv shows the
 * French CV in the English site. It defaults to the site's language.
 *
 * Why Suspense: `searchParams` only exist per request. The boundary's fallback, the CV in the
 * site's language, is prerendered with the rest of the page, so /en/cv stays static and fully
 * readable without JS. With ?lang=…, the server streams the other version into the same
 * response, so a shared link never flashes the wrong language. The EN | FR switch is a plain
 * link to that URL: it works without JS too.
 */
export default async function CvPage({ params, searchParams }: PageProps<"/[locale]/cv">) {
  const locale = await resolveLocale(params);
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 pt-10 pb-24 focus-visible:outline-none md:px-10 md:pt-14 print:max-w-none print:p-0"
    >
      <Suspense fallback={<CvView locale={locale} lang={locale} />}>
        <RequestedCv locale={locale} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RequestedCv({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/cv">["searchParams"];
}) {
  const { lang } = await searchParams;
  return <CvView locale={locale} lang={isCvLang(lang) ? lang : locale} />;
}

/** Toolbar (screen only) + sheet. UI strings follow the site (`locale`), the CV follows `lang`. */
async function CvView({ locale, lang }: { locale: AppLocale; lang: CvLang }) {
  const t = await getTranslations({ locale, namespace: "cv" });
  const button =
    "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-mono text-xs transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97]";

  return (
    <>
      <div className="mx-auto mb-8 flex max-w-[794px] flex-wrap items-center justify-between gap-x-6 gap-y-4 font-mono text-label print:hidden">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href="/" className="group text-muted transition-colors hocus:text-fg">
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block transition-transform duration-200 group-hocus:-translate-x-1"
            >
              ←
            </span>
            {t("back")}
            <span className="sr-only"> — {t("backLabel")}</span>
          </Link>
          <span className="text-cm">{t("label")}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={t("langLabel")}
            className="flex items-center rounded-lg border border-line p-0.5 text-xs"
          >
            {CV_LANGS.map((l, i) => (
              <span key={l} className="flex items-center">
                {i > 0 && (
                  <span aria-hidden="true" className="px-0.5 text-line">
                    |
                  </span>
                )}
                <Link
                  href={{ pathname: "/cv", query: { lang: l } }}
                  replace
                  scroll={false}
                  hrefLang={l}
                  aria-current={l === lang ? "true" : undefined}
                  className={cn(
                    "rounded-md px-2.5 py-2 transition-colors",
                    l === lang ? "bg-surface-2 text-fg" : "text-muted hocus:text-fg",
                  )}
                >
                  {l.toUpperCase()}
                  <span className="sr-only"> — {t(`langName.${l}`)}</span>
                </Link>
              </span>
            ))}
          </div>
          {profile.cv.available && (
            <a
              href={profile.cv[lang]}
              download
              hrefLang={lang}
              type="application/pdf"
              className={cn(button, "border border-line text-fg hocus:border-muted")}
            >
              {t("pdf")}
              <span className="sr-only"> — {t(`langName.${lang}`)}</span>
              <span aria-hidden="true">↓</span>
            </a>
          )}
          <PrintButton label={t("print")} />
        </div>
      </div>

      <div className="rz-sheet-wrap">
        <CvSheet cv={cv[lang]} lang={lang} />
      </div>
    </>
  );
}
