import { expect, test, type Page } from "@playwright/test";

async function setMotion(page: Page, motion: "on" | "off") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("rz-motion", m);
    } catch {}
  }, motion);
}

const visibleWords = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("[data-word]")].filter(
        (w) => getComputedStyle(w).opacity === "1",
      ).length,
  );

test("motion off: final text + symbol table, toggle swaps instantly", async ({ page }) => {
  await setMotion(page, "off");
  await page.goto("/en");
  const total = await page.locator("[data-word]").count();
  expect(total).toBeGreaterThan(20);
  expect(await visibleWords(page)).toBe(total);
  await expect(page.locator("#lex dl dt")).toHaveText([
    "location",
    "school",
    "degree",
    "graduates",
    "languages",
    "status",
  ]);
  // The chips never reach assistive tech; the paragraph is always in the DOM.
  await expect(page.locator("[data-stream]")).toHaveAttribute("aria-hidden", "true");

  const toggle = page.getByRole("button", { name: /view as tokens/ });
  await toggle.click();
  await expect(page.locator("[data-stream]")).toBeVisible();
  await expect(page.getByRole("button", { name: /view as text/ })).toBeVisible();
  await expect(page.locator("#lex p").first()).toBeAttached();
});

test("motion on: tokens assemble once, then stay as text when scrolling back up", async ({
  page,
}) => {
  await setMotion(page, "on");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/en");
  await page.waitForTimeout(2200);
  const total = await page.locator("[data-word]").count();

  // Past the hero (it locks), to the token stream.
  const scrollToBio = (ratio: number) =>
    page.evaluate((r) => {
      const top = document.querySelector("[data-bio]")!.getBoundingClientRect().top + scrollY;
      window.scrollTo(0, top - innerHeight * r);
    }, ratio);
  await page.mouse.move(640, 400);
  // Wheel just until the hero has played and unpinned; stop before reaching the bio.
  for (let i = 0; i < 40 && (await page.locator(".pin-spacer").count()) > 0; i++) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  await scrollToBio(0.7);
  await page.waitForTimeout(1200);
  expect(await visibleWords(page)).toBe(0); // token state

  await scrollToBio(0.05);
  await page.waitForTimeout(2000);
  expect(await visibleWords(page)).toBe(total); // assembled

  await scrollToBio(0.8);
  await page.waitForTimeout(1200);
  expect(await visibleWords(page)).toBe(total); // locked: no reverse
  await expect(page.getByRole("button", { name: /view as tokens/ })).toBeVisible();
});

test("a #lex URL lands on the final text", async ({ page }) => {
  await setMotion(page, "on");
  await page.goto("/en#lex");
  await page.waitForTimeout(1500);
  expect(await visibleWords(page)).toBe(await page.locator("[data-word]").count());
});
