import { expect, test } from "@playwright/test";
import { open, setMotion } from "./helpers";

test.use({ viewport: { width: 1280, height: 800 } });

test("every project link on the home page opens a real project page", async ({ page, request }) => {
  await setMotion(page, "off");
  await open(page, "/en");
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
  await open(page, "/en/work/unilane");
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

  await page.getByRole("link", { name: /Back to the build artifacts/ }).click();
  await expect(page).toHaveURL(/\/en#compile$/);
  await expect(page.locator("#compile")).toBeInViewport();
});

test("rail link from a project page goes home to that stage", async ({ page }) => {
  await setMotion(page, "off");
  await open(page, "/fr/work/freeness");
  await page
    .getByRole("navigation", { name: /étapes|stages/i })
    .getByRole("link", { name: /02/ })
    .click();
  await expect(page).toHaveURL(/\/fr#parse$/);
  await expect(page.locator("#parse")).toBeInViewport();
});

test("project media: video first, whole gallery, lightbox, no live links", async ({ page }) => {
  await setMotion(page, "off");
  for (const [slug, count] of [
    ["unilane", 13],
    ["freeness", 6],
    ["vitanova", 10],
  ] as const) {
    await open(page, `/en/work/${slug}`);
    const shots = page.getByRole("link", { name: /^Open screenshot/ });
    await expect(shots).toHaveCount(count);
    await expect(page.getByRole("link", { name: /open live site/ })).toHaveCount(0);
    await expect(page.locator("main video")).toHaveCount(slug === "unilane" ? 1 : 0);

    await shots.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // The screenshot fills the stage (1280 wide minus the arrow gutters), not its file's size.
    await expect.poll(async () => (await dialog.locator("img").boundingBox())?.width).toBe(1088);
    await page.keyboard.press("ArrowLeft");
    await expect(dialog).toContainText(`${String(count).padStart(2, "0")} /`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }

  await open(page, "/en/work/unilane");
  const video = page.locator("main video");
  await expect(video).toHaveAttribute("poster", /unilane-01-home-dark/);
  expect(
    await video.evaluate((v: HTMLVideoElement) => [v.muted, v.controls, v.autoplay, v.paused]),
  ).toEqual([true, true, false, true]);
});
