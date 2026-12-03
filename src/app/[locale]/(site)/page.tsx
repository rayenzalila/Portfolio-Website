import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/ui/JsonLd";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { personGraph } from "@/lib/seo/structuredData";
import { Compile } from "@/components/sections/compile/Compile";
import { Hero } from "@/components/sections/hero/Hero";
import { Lex } from "@/components/sections/lex/Lex";
import { Link } from "@/components/sections/link/Link";
import { Parse } from "@/components/sections/parse/Parse";
import { Run } from "@/components/sections/run/Run";
import { StageDivider } from "@/components/sections/StageDivider";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "meta" });
  const tOg = await getTranslations({ locale, namespace: "og" });
  return pageMetadata({
    locale,
    path: "",
    title: t("title"),
    description: t("description"),
    type: "profile",
    absoluteTitle: true,
    image: { path: `/${locale}/opengraph-image/card`, alt: tOg("homeAlt") },
  });
}

/**
 * The one-page compile journey: 00 source → 05 run.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-[1320px] px-4 focus-visible:outline-none md:px-10"
    >
      <Hero />
      {/* Each stage boundary is a divider line (the mockup's border-top between sections,
          with the stage that just compiled and the one coming next written on it).
          No <Suspense> around the stages: their async server components would then stream
          as hidden out-of-order segments, unreadable without JS. */}
      <StageDivider from="source" to="lex" />
      <Lex />
      <StageDivider from="lex" to="parse" />
      <Parse />
      <StageDivider from="parse" to="compile" />
      <Compile />
      <StageDivider from="compile" to="link" />
      <Link />
      <StageDivider from="link" to="run" />
      <Run />
      <JsonLd data={personGraph(locale)} />
    </main>
  );
}
