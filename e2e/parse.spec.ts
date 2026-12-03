import { expect, test, type Page } from "@playwright/test";
import { approach, open, setMotion } from "./helpers";

const tree = (page: Page) => page.locator("#parse svg[role=tree]");
const panel = (page: Page) => page.locator("#parse aside");

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("hover a tool → path + used-in panel with project links", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#parse");
    await expect(tree(page)).toBeVisible();
    await expect(page.locator("#parse [data-node]")).toHaveCount(25);

    await page.getByRole("treeitem", { name: /^Supabase,/ }).hover();
    await expect(panel(page)).toContainText("Backend › Supabase");
    await expect(panel(page)).toContainText("used in 1 artifact");
    await expect(panel(page).getByRole("link", { name: /Freeness app/ })).toHaveAttribute(
      "href",
      "/en/work/freeness",
    );

    await page.getByRole("treeitem", { name: /^Oracle,/ }).hover();
    await expect(panel(page)).toContainText("used in: coursework · École Polytechnique de Sousse");
  });

  test("FR: coursework line for tools outside listed projects", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/fr#parse");
    await page.getByRole("treeitem", { name: /^Selenium,/ }).hover();
    await expect(panel(page)).toContainText("vu en cours · École Polytechnique de Sousse");
  });

  test("arrow keys move between nodes, Enter opens the panel, Esc returns", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#parse");
    await page.getByRole("treeitem", { name: /^PROGRAM rayen/ }).focus();
    await page.keyboard.press("ArrowDown"); // Frontend
    await page.keyboard.press("ArrowRight"); // Mobile
    await page.keyboard.press("ArrowRight"); // Backend
    await page.keyboard.press("ArrowDown"); // Node / Express
    await page.keyboard.press("ArrowDown"); // Supabase
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", /^Supabase,/);
    await page.keyboard.press("Enter");
    await expect(page.locator(":focus")).toHaveAttribute("href", "/en/work/freeness");
    await page.keyboard.press("Escape");
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", /^Supabase,/);
  });

  test("motion on: nodes start hidden and parse in once", async ({ page }) => {
    await setMotion(page, "on");
    await open(page, "/en");
    await page.waitForTimeout(1500);
    const opacities = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("#parse [data-node]")].map(
          (n) => getComputedStyle(n).opacity,
        ),
      );
    // Readable until the tree is about a screen away (useArmed).
    expect((await opacities()).every((o) => o === "1")).toBe(true);
    // Past the hero pin (wheel), then close to the tree: start state.
    await page.mouse.move(640, 400);
    for (let i = 0; i < 40 && (await page.locator(".pin-spacer").count()) > 0; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(120);
    }
    await approach(page, "#parse svg");
    await expect.poll(async () => (await opacities()).every((o) => o === "0")).toBe(true);
    await page.evaluate(() => document.querySelector("#parse svg")!.scrollIntoView());
    await page.waitForTimeout(3000);
    expect((await opacities()).every((o) => o === "1")).toBe(true);
  });
});

test("mobile: collapsible explorer with the same data", async ({ page }) => {
  await setMotion(page, "off");
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "/en#parse");
  await expect(tree(page)).toBeHidden();
  await page.locator("#parse summary", { hasText: "Supabase" }).click();
  await expect(page.locator("#parse").getByRole("link", { name: /Freeness app/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
