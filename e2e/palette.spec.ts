import { expect, test, type Page } from "@playwright/test";

async function setMotion(page: Page, motion: "on" | "off") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("rz-motion", m);
    } catch {}
  }, motion);
}

/** Keyboard shortcuts only work once React has hydrated and attached its listeners. */
async function load(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

const input = (page: Page) => page.getByRole("combobox", { name: /command|commande/i });

test.describe("command palette", () => {
  test.beforeEach(async ({ page }) => setMotion(page, "off"));

  test("opens with Ctrl+K and /, closes with Escape", async ({ page }) => {
    await load(page, "/en");
    await page.keyboard.press("Control+k");
    await expect(input(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(input(page)).toBeHidden();
    await page.keyboard.press("/");
    await expect(input(page)).toBeFocused();
  });

  test("opens from the status bar at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await load(page, "/en");
    await page
      .getByRole("complementary", { name: "Editor status" })
      .getByRole("button", { name: "Open command palette" })
      .click();
    await expect(input(page)).toBeFocused();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("searches with BM25 and highlights the match", async ({ page }) => {
    await load(page, "/en");
    await page.keyboard.press("Control+k");
    await input(page).fill("postgre");
    const first = page.getByRole("option").first();
    await expect(first).toContainText("PostgreSQL");
    await expect(first.locator("mark")).toHaveText("PostgreSQL");
  });

  test("runs commands: theme, goto, history", async ({ page }) => {
    await load(page, "/en");
    await page.keyboard.press("Control+k");
    await input(page).fill("theme paper");
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "paper");

    await page.keyboard.press("ArrowUp");
    await expect(input(page)).toHaveValue("theme paper");

    await input(page).fill("goto link");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#link$/);
    await expect(page.locator("#link")).toBeFocused();
  });

  test("sudo hire rayen lands on contact", async ({ page }) => {
    await load(page, "/fr");
    await page.keyboard.press("Control+k");
    await input(page).fill("sudo hire rayen");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("log")).toContainText("accès accordé");
    await expect(page).toHaveURL(/#run$/, { timeout: 5000 });
  });
});
