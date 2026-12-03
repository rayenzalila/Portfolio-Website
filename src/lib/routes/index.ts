import { projects } from "@/data/projects";
import { routing } from "@/i18n/routing";

/**
 * Every page route under src/app/[locale], written the way the folders are named. The proxy
 * rewrites any localized URL that matches none of them to the 404 page.
 *
 * Dynamic segments are checked against the data, not a list: `[slug]` accepts exactly the slugs
 * in src/data/projects.ts, so adding a project there makes /{locale}/work/{slug} (and its share
 * image) known automatically. routes.test.ts walks src/app/[locale] and fails if a page folder
 * is missing from this table, so a new route can't silently 404 either.
 */
export const PAGE_ROUTES = ["", "/cv", "/segfault", "/work/[slug]"] as const;

/** Routes whose folder has an opengraph-image file: `{route}/opengraph-image/{id}`. */
export const OG_ROUTES = ["", "/work/[slug]"] as const;

/** Allowed values of each dynamic segment, read from the data at call time. */
const PARAMS: Record<string, () => Iterable<string>> = {
  slug: () => projects.map((p) => p.slug),
};

const LOCALES = routing.locales.join("|");
export const LOCALIZED = new RegExp(`^/(${LOCALES})(?:/|$)`);

const split = (route: string) => route.split("/").filter(Boolean);

function matches(pattern: string[], segments: string[]): boolean {
  if (pattern.length !== segments.length) return false;
  return pattern.every((part, i) => {
    const param = /^\[(\w+)\]$/.exec(part)?.[1];
    if (!param) return part === segments[i];
    const allowed = PARAMS[param];
    if (!allowed) throw new Error(`lib/routes: no values for [${param}]`);
    return new Set(allowed()).has(segments[i]);
  });
}

export function isKnownRoute(pathname: string): boolean {
  if (!LOCALIZED.test(pathname)) return false;
  let segments: string[];
  try {
    segments = pathname.split("/").filter(Boolean).slice(1).map(decodeURIComponent);
  } catch {
    return false; // malformed percent-encoding
  }
  // A share image: `{route}/opengraph-image` or `{route}/opengraph-image/{id}`.
  const og = segments.lastIndexOf("opengraph-image");
  if (og !== -1 && og >= segments.length - 2) {
    const route = segments.slice(0, og);
    return OG_ROUTES.some((r) => matches(split(r), route));
  }
  return PAGE_ROUTES.some((r) => matches(split(r), segments));
}
