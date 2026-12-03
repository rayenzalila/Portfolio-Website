import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { projects } from "@/data/projects";
import { routing } from "@/i18n/routing";
import { isKnownRoute as isKnown, OG_ROUTES, PAGE_ROUTES } from ".";

const APP = join(process.cwd(), "src", "app", "[locale]");

/** Route of every file named `name` under src/app/[locale], route groups like (site) removed. */
function routesOf(pattern: RegExp): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (pattern.test(entry.name)) {
        const parts = relative(APP, dir)
          .split(sep)
          .filter((p) => p && !/^\(.*\)$/.test(p));
        out.push(parts.length ? `/${parts.join("/")}` : "");
      }
    }
  };
  walk(APP);
  return out;
}

describe("proxy 404 routing", () => {
  it("lists every page folder of src/app/[locale]", () => {
    const pages = routesOf(/^page\.tsx$/);
    expect(pages.length).toBeGreaterThan(0);
    for (const route of pages) expect(PAGE_ROUTES, `add "${route}" to lib/routes`).toContain(route);
    const images = routesOf(/^opengraph-image\.tsx$/);
    for (const route of images) expect(OG_ROUTES, `add "${route}" to OG_ROUTES`).toContain(route);
  });

  it("knows every project in projects.ts, in every locale, without a manual list", () => {
    for (const locale of routing.locales) {
      for (const { slug } of projects) {
        expect(isKnown(`/${locale}/work/${slug}`), slug).toBe(true);
        expect(isKnown(`/${locale}/work/${slug}/`), slug).toBe(true);
        expect(isKnown(`/${locale}/work/${slug}/opengraph-image/card`), slug).toBe(true);
      }
    }
  });

  it("knows every page route", () => {
    for (const path of ["/en", "/fr/", "/en/cv", "/en/opengraph-image/card", "/en/segfault"]) {
      expect(isKnown(path), path).toBe(true);
    }
  });

  it("sends everything else to the segfault page", () => {
    for (const path of [
      "/en/xyz",
      "/fr/work",
      "/en/work/nope",
      "/en/work/nope/opengraph-image/card",
      "/en/cv/opengraph-image/card",
      "/en/work/freeness/extra",
      "/en/cv/old",
      "/en/work/%E0%A4%A",
      "/de/cv",
    ]) {
      expect(isKnown(path), path).toBe(false);
    }
  });
});
