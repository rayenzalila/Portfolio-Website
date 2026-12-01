import { expect, test, type Page } from "@playwright/test";

async function setMotion(page: Page, motion: "on" | "off") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("rz-motion", m);
    } catch {}
  }, motion);
}

test.use({ viewport: { width: 1280, height: 800 } });

test("every project link on the home page opens a real project page", async ({ page, request }) => {
  await setMotion(page, "off");
  await page.goto("/en");
  const hrefs = await page
    .locator('main a[href*="/work/"]')
    .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")!))]);
  expect(hrefs.sort()).toEqual([
    "/en/work/bi-pipeline",
    "/en/work/freeness",
    "/en/work/unilane",
    "/en/work/vitanova",
  ]);
  for (const href of hrefs) {
    for (const path of [href, href.replace("/en/", "/fr/")]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
  }
  expect((await request.get("/en/work/does-not-exist")).status()).toBe(404);
});

test("project page: facts, features, stack, next artifact, back to work", async ({ page }) => {
  await setMotion(page, "off");
  await page.goto("/en/work/unilane");
  await expect(page).toHaveTitle(/^Unilane — Rayen Zalila/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Unilane/);

  const facts = page.locator("dl");
  await expect(facts).toContainText("2026");
  await expect(facts).toContainText("in build");
  await expect(page.locator("main ol li")).toHaveCount(5);
  await expect(page.getByText("// in build — not public yet")).toBeVisible();

  // The rail marks project pages as 03 · compile.
  await expect(page.locator('[aria-current="location"]')).toContainText("compile");

  await page.getByRole("link", { name: /next artifact/ }).click();
  await expect(page).toHaveURL(/\/en\/work\/vitanova$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Vitanova/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.getByRole("link", { name: "Back to the build artifacts" }).click();
  await expect(page).toHaveURL(/\/en#compile$/);
  await expect(page.locator("#compile")).toBeInViewport();
});

test("rail link from a project page goes home to that stage", async ({ page }) => {
  await setMotion(page, "off");
  await page.goto("/fr/work/freeness");
  await page
    .getByRole("navigation", { name: /étapes|stages/i })
    .getByRole("link", { name: /02/ })
    .click();
  await expect(page).toHaveURL(/\/fr#parse$/);
  await expect(page.locator("#parse")).toBeInViewport();
});
