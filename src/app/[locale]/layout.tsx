import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import "lenis/dist/lenis.css";
import "../globals.css";
import { ActiveStageProvider } from "@/components/chrome/ActiveStageProvider";
import { Background } from "@/components/chrome/Background";
import { Footer } from "@/components/chrome/Footer";
import { PaletteProvider } from "@/components/chrome/palette/PaletteProvider";
import { SkipLink } from "@/components/chrome/SkipLink";
import { StatusBar } from "@/components/chrome/StatusBar";
import { TopBar } from "@/components/chrome/TopBar";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { RouteWipe } from "@/components/motion/RouteWipe";
import { profile } from "@/data/profile";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { prefsInitScript } from "@/lib/prefs";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title"),
    description: t("description"),
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0C0C0E" },
    { media: "(prefers-color-scheme: light)", color: "#F4F2EC" },
  ],
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    // suppressHydrationWarning: the inline script adds data-theme/data-motion to <html> before
    // React hydrates, so the server and client attributes differ on purpose.
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsInitScript }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <MotionProvider>
            <ActiveStageProvider>
              <PaletteProvider>
                <SkipLink />
                <Background />
                <TopBar />
                {children}
                <Footer />
                <StatusBar timeZone={profile.location.timezone} />
                <RouteWipe />
              </PaletteProvider>
            </ActiveStageProvider>
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
