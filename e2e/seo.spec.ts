import { expect, test } from "@playwright/test";

test("home: canonical, hreflang, OG card and Person JSON-LD", async ({ page }) => {
  await page.goto("/fr");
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
  await page.goto("/en/work/unilane");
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

test("cv: printable, leadership last, no business role, chrome hidden in print", async ({
  page,
}) => {
  await page.goto("/en/cv");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rayen Zalila");
  await expect(page.locator("main")).toContainText("Frontend Development Intern");
  await expect(page.locator("main")).not.toContainText("Business Development");
  const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(headings.at(-1)).toBe("Leadership");
  await expect(page.locator("main")).toContainText("Organizing Committee President");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header[data-topbar]")).toBeHidden();
});
