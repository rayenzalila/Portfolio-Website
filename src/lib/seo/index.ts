import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { routing, type AppLocale } from "@/i18n/routing";

/**
 * One place for absolute URLs, canonical/hreflang alternates and the shared Open Graph fields.
 *
 * Site origin, in order: NEXT_PUBLIC_SITE_URL (set it once the domain is known), then the
 * production URL Vercel injects at build time, then localhost for `pnpm dev`.
 */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
);

/** Narrows a route param to a known locale (falls back to the default one). */
export function toLocale(raw: string): AppLocale {
  return hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
}

export const OG_LOCALE: Record<AppLocale, string> = { en: "en_US", fr: "fr_FR" };

/** "/work/unilane" → "/fr/work/unilane". "" or "/" → "/fr". */
export function localePath(locale: AppLocale, path = ""): string {
  const clean = path === "/" ? "" : path;
  return `/${locale}${clean}`;
}

export function absoluteUrl(path: string): string {
  return new URL(path, siteUrl).toString();
}

/** hreflang map for one page: every locale plus x-default (the default locale). */
export function languageAlternates(path = ""): Record<string, string> {
  return {
    ...Object.fromEntries(routing.locales.map((l) => [l, localePath(l, path)])),
    "x-default": localePath(routing.defaultLocale, path),
  };
}

type PageMetaInput = {
  locale: AppLocale;
  /** Path without the locale prefix: "" for home, "/work/unilane", "/cv". */
  path: string;
  title: string;
  description: string;
  type?: "website" | "article" | "profile";
  /** true = use the title as-is, without the layout's "%s — Rayen Zalila" template. */
  absoluteTitle?: boolean;
  /** Share card: path of an opengraph-image route + alt. Defaults to the [locale] home card. */
  image?: { path: string; alt: string };
};

/**
 * Per-page metadata: canonical URL, hreflang alternates, Open Graph and Twitter card.
 * The OG image itself comes from the nearest opengraph-image.tsx file, which Next merges in.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  type = "website",
  absoluteTitle = false,
  image: card,
}: PageMetaInput): Metadata {
  const url = localePath(locale, path);
  // A page's `openGraph` replaces the parent's (file-based images included), so the card is
  // always listed explicitly: the page's own one, or the [locale] home card.
  const image = {
    url: card?.path ?? `${localePath(locale)}/opengraph-image/card`,
    width: 1200,
    height: 630,
    alt: card?.alt ?? title,
  };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      url,
      title,
      description,
      siteName: "Rayen Zalila",
      locale: OG_LOCALE[locale],
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Serializes JSON-LD for a <script> tag. Escapes "<" so the content can't close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
