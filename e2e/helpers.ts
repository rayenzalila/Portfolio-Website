import { expect, type Page } from "@playwright/test";

/** Stores the motion preference before the page's own scripts run. */
export async function setMotion(page: Page, motion: "on" | "off") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("rz-motion", m);
    } catch {}
  }, motion);
}

/**
 * Waits until the page can take input: React has hydrated (the layout's ReadyMark sets
 * `html[data-ready]` after every provider has attached its listeners) and the web fonts are in,
 * so layout measurements are final. This replaces "networkidle" and fixed sleeps: on a cold
 * server the first render is slow, and a key pressed before hydration simply goes nowhere.
 */
export async function ready(page: Page) {
  await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

/** Navigates and waits for the page to be ready. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await ready(page);
}

/**
 * Scrolls so `selector` sits half a screen below the fold: close enough for its section to
 * arm its scroll animation (useArmed, one-screen margin) and show the start state, not yet
 * at the trigger that plays it.
 */
export async function approach(page: Page, selector: string) {
  await page.evaluate((sel) => {
    const top = document.querySelector(sel)!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - window.innerHeight * 1.5));
  }, selector);
}
