import { expect, test, type Page } from "@playwright/test";
import { approach, open, setMotion } from "./helpers";

const commits = (page: Page) => page.locator("#link [data-commit]");

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("git log: one commit per role, graph lanes, click expands the diff", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#link");
    await expect(commits(page)).toHaveCount(6);
    await expect(commits(page).first()).toContainText("HEAD");
    await expect(commits(page).first()).toContainText(/[0-9a-f]{7}/);

    const intern = commits(page).nth(1);
    await expect(intern).toContainText("tag: v1.0-mobile-app-shipped");
    await expect(intern.getByText("fixed Netlify deploy previews")).toBeHidden();
    await intern.locator("summary").click();
    await expect(intern.getByText("fixed Netlify deploy previews")).toBeVisible();
    await expect(intern).toContainText("branch");
    await expect(intern).toContainText("freeness");
  });

  test("draw-down: commits appear as the line reaches them, once", async ({ page }) => {
    await setMotion(page, "on");
    await open(page, "/en");
    const last = page.locator("#link [data-commit]:last-child summary");
    // Fully readable until the section is about a screen away (useArmed), then the start state.
    await expect(last).toHaveCSS("opacity", "1");
    await approach(page, "#link");
    await expect(last).toHaveCSS("opacity", "0");
    await page.locator("#run").scrollIntoViewIfNeeded();
    await expect(last).toHaveCSS("opacity", "1", { timeout: 5000 });
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("FR, single column with branch borders, no horizontal scroll", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/fr#link");
    await expect(page.locator("#link [data-rail]").first()).toBeVisible();
    await expect(commits(page).nth(3)).toContainText("Président du comité d’organisation");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBe(0);
  });
});
