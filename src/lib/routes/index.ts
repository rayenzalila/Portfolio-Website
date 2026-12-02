import { projects } from "@/data/projects";
import { routing } from "@/i18n/routing";

/**
 * Every page route of the site, as one pattern. The proxy rewrites any localized URL that
 * doesn't match it to the 404 page. Add new routes here.
 */
const SLUGS = new Set(projects.map((p) => p.slug));
const LOCALES = routing.locales.join("|");
const OG = "opengraph-image(?:/[^/]+)?";
const KNOWN = new RegExp(
  `^/(?:${LOCALES})(?:/|/cv/?|/${OG}|/work/([^/]+)(?:/|/${OG})?|/segfault/?)?$`,
);
export const LOCALIZED = new RegExp(`^/(${LOCALES})(?:/|$)`);

export function isKnownRoute(pathname: string) {
  const match = KNOWN.exec(pathname);
  if (!match) return false;
  const slug = match[1];
  if (slug === undefined) return true;
  try {
    return SLUGS.has(decodeURIComponent(slug));
  } catch {
    return false;
  }
}
