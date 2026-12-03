import { expect, test, type Page } from "@playwright/test";
import { approach, open, setMotion } from "./helpers";

const form = (page: Page) => page.locator("#run form");
const box = (page: Page, name: string) => form(page).getByRole("textbox", { name, exact: true });

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("errors are shown per field, announced, and the first one is focused", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#run");
    await form(page)
      .getByRole("button", { name: /execute/ })
      .click();
    await expect(box(page, "name")).toBeFocused();
    await expect(box(page, "name")).toHaveAttribute("aria-invalid", "true");
    await expect(form(page)).toContainText("name: at least 2 characters");
    await expect(form(page)).toContainText("type: pick one");
    await expect(form(page).locator("[aria-live=assertive]")).toHaveText(
      "4 fields need fixing: name, email, type, message",
    );
  });

  test("submit → sending… ✓ delivered, then run again", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#run");
    await box(page, "name").fill("Amira Ben Salah");
    await box(page, "email").fill("amira@company.tn");
    await form(page).getByRole("radio", { name: "freelance project" }).check({ force: true });
    await box(page, "message").fill("We have a web app idea and would love to talk.");
    await form(page)
      .getByRole("button", { name: /execute/ })
      .click();
    await expect(form(page).getByRole("status")).toContainText(
      "✓ delivered. I'll reply within 48h.",
    );
    await form(page)
      .getByRole("button", { name: /run again/ })
      .click();
    await expect(box(page, "name")).toHaveValue("");
  });

  test("honeypot is out of reach and classic view keeps the same form", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/en#run");
    await expect(page.locator("#contact-website")).toHaveAttribute("tabindex", "-1");
    await form(page).getByRole("button", { name: "use classic form" }).click();
    await expect(form(page).getByRole("button", { name: "Send message" })).toBeVisible();
    await expect(box(page, "email")).toBeVisible();
  });

  test("copy email shows a toast", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await setMotion(page, "off");
    await open(page, "/en#run");
    await page.getByRole("button", { name: /^rayenzalila@gmail\.com\W+copy$/ }).click();
    await expect(page.getByText("copied to clipboard")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("rayenzalila@gmail.com");
  });

  test("motion on: the command types itself once", async ({ page }) => {
    await setMotion(page, "on");
    await open(page, "/en");
    const firstChar = page.locator("#run [data-char]").first();
    await expect(firstChar).toHaveCSS("opacity", "1"); // readable until armed
    await approach(page, "#run form");
    await expect(firstChar).toHaveCSS("opacity", "0");
    await page.locator("#run form").scrollIntoViewIfNeeded();
    await expect(page.locator("#run [data-char]").last()).toHaveCSS("opacity", "1", {
      timeout: 5000,
    });
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("FR labels, footer exit 0, no horizontal scroll", async ({ page }) => {
    await setMotion(page, "off");
    await open(page, "/fr#run");
    await expect(box(page, "nom")).toBeVisible();
    await expect(page.locator("footer")).toContainText("exit 0");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBe(0);
  });
});
