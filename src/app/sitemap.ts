import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";
import { routing } from "@/i18n/routing";
import { absoluteUrl, localePath } from "@/lib/seo";

/**
 * /sitemap.xml — every page in every locale, each entry listing its language alternates
 * (Google reads them as hreflang).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    ...projects.map((p) => ({ path: `/work/${p.slug}`, priority: 0.8 })),
    { path: "/cv", priority: 0.6 },
  ];

  return pages.flatMap(({ path, priority }) => {
    const languages = {
      ...Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(localePath(l, path))])),
      "x-default": absoluteUrl(localePath(routing.defaultLocale, path)),
    };
    return routing.locales.map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      changeFrequency: "monthly" as const,
      priority,
      alternates: { languages },
    }));
  });
}
