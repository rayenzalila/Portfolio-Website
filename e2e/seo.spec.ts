import { expect, test } from "@playwright/test";
import { open } from "./helpers";

test("home: canonical, hreflang, OG card and Person JSON-LD", async ({ page }) => {
  await open(page, "/fr");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr$/);
  for (const lang of ["en", "fr", "x-default"]) {
    await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveCount(1);
  }
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/\/fr\/opengraph-image\/card$/);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  const person = ld["@graph"].find((n: { "@type": string }) => n["@type"] === "Person");
  expect(person.sameAs).toHaveLength(2);
  expect(person.alumniOf.name).toBe("École Polytechnique de Sousse");
});

test("project page: own OG card and SoftwareSourceCode JSON-LD", async ({ page, request }) => {
  await open(page, "/en/work/unilane");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toMatch(/\/en\/work\/unilane\/opengraph-image\/card$/);
  const img = await request.get("/en/work/unilane/opengraph-image/card");
  expect(img.headers()["content-type"]).toBe("image/png");
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(ld).toContain("SoftwareSourceCode");
});

test("sitemap, robots, manifest", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/fr/work/bi-pipeline");
  expect(sitemap).toContain('hreflang="x-default"');
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect((await request.get("/manifest.webmanifest")).ok()).toBe(true);
});

test("OCVP Marketing reads Aug 2025 → Oct 2025 in the git log, EN + FR", async ({ page }) => {
  const cases = [
    { locale: "en", log: "Aug 2025 → Oct 2025" },
    { locale: "fr", log: "août 2025 → oct. 2025" },
  ];
  for (const { locale, log } of cases) {
    await open(page, `/${locale}`);
    await expect(page.locator("#link li", { hasText: "OCVP Marketing" }).first()).toContainText(
      log,
    );
  }
});
