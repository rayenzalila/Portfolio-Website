import { expect, test } from "@playwright/test";

/** CLAUDE.md: the page must be fully readable with JS disabled (server-rendered text). */
test.use({ javaScriptEnabled: false });

test("home: every stage is visible without JavaScript", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ["source", "lex", "parse", "compile", "link", "run"]) {
    await expect(page.locator(`#${id}`), id).toBeVisible();
  }
  await expect(page.locator("#lex [data-prose]")).toContainText("Rayen");
  await expect(page.locator("#link [data-commit]").first()).toBeVisible();
  await expect(page.locator("#run form")).toBeVisible();
});

test("project page and 404 are readable without JavaScript", async ({ page }) => {
  await page.goto("/fr/work/unilane");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Unilane/);
  await expect(page.locator("main ol li").first()).toBeVisible();
  const res = await page.goto("/en/nope");
  expect(res?.status()).toBe(404);
  await expect(page.locator("main")).toBeVisible();
});

test("cv is readable without JavaScript, in the site's language", async ({ page }) => {
  await page.goto("/fr/cv");
  const sheet = page.locator("article.rz-sheet:visible");
  await expect(sheet).toHaveCount(1);
  await expect(sheet).toHaveAttribute("lang", "fr");
  await expect(sheet.getByRole("heading", { level: 2 }).first()).toHaveText("Formation");
  // The EN | FR switch is a plain link, so it works without JS too (server-rendered).
  await page.getByRole("link", { name: /^EN/ }).click();
  await expect(page).toHaveURL(/lang=en/);
});
