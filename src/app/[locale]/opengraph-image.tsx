import { getTranslations } from "next-intl/server";
import { profile } from "@/data/profile";
import { routing } from "@/i18n/routing";
import { buildHeroSource } from "@/components/sections/hero/source";
import { toLocale } from "@/lib/seo";
import { OG_SIZE, renderOgCard } from "@/lib/seo/og";

/**
 * Share card for the home page (and any page under [locale] without its own card, e.g. /cv):
 * the same rayen.zl source the hero types out, lexed by the real zl lexer.
 */
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** One card per locale; this is what localizes the alt text. (`params` is a plain object here.) */
export async function generateImageMetadata({
  params,
}: {
  params: { locale: string } | Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "og" });
  return [{ id: "card", alt: t("homeAlt"), size: OG_SIZE, contentType }];
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale });
  const label = t("hero.label", {
    city: profile.location.city.toLowerCase(),
    country: t("hero.country"),
  });
  const source = buildHeroSource({
    comment: label,
    firstName: profile.firstName,
    lastName: profile.lastName,
    builds: profile.builds,
    stack: profile.stack,
    status: t("status.open"),
  });
  const code = source.lines.map((line) => line.map((s) => s.text).join("")).join("\n");

  return renderOgCard({
    tab: "rayen.zl",
    stage: `// 00 — ${t("stages.source")}`,
    source: code,
    title: `${profile.firstName} ${profile.lastName}`,
    subtitle: t("hero.subtitle"),
    status: t("status.open"),
    build: t("og.build"),
  });
}
