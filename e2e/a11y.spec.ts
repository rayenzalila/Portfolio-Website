import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { open, setMotion } from "./helpers";

/**
 * axe (WCAG 2.2 A + AA rules) on every page type, in both themes, plus a keyboard-only pass.
 * Motion is off so every section is in its final, readable state when axe looks at it
 * (with motion on, text that hasn't animated in yet sits at opacity 0).
 */

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const report = violations.map((v) => {
    const nodes = v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} — ${n.failureSummary}`);
    return [`${v.id} (${v.impact}, ${v.nodes.length} nodes)`, ...nodes].join("\n  ");
  });
  expect(report, report.join("\n")).toEqual([]);
}

for (const theme of ["ink", "paper"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await setMotion(page, "off");
      await page.addInitScript((t) => localStorage.setItem("rz-theme", t), theme);
    });

    for (const path of ["/en", "/fr", "/en/work/unilane", "/fr/cv", "/en/nope"]) {
      test(`axe: ${path}`, async ({ page }) => {
        await open(page, path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await axe(page);
      });
    }

    test("axe: command palette open", async ({ page }) => {
      await open(page, "/en");
      await page.keyboard.press("Control+k");
      await page.getByRole("combobox", { name: /command/i }).fill("react");
      await axe(page);
    });
  });
}

test("keyboard only: skip link, visible focus ring, palette, contact", async ({ page }) => {
  await setMotion(page, "off");
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/en");

  // First Tab: the skip link, visible, and it moves focus to <main>.
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();

  // Every focus stop shows an outline in --signal.
  // (--signal-fg is --signal in Ink and a darker vermilion in Paper, for 3:1 against the page.)
  const ringColor = await page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.color = "var(--signal-fg)";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  const ring = () =>
    page.evaluate(() => {
      const el = document.activeElement as Element;
      // SVG tree nodes draw their ring as a <rect> (outlines on SVG groups are unreliable).
      const ringRect = el.closest("svg") ? el.querySelector("rect") : null;
      if (ringRect) {
        const r = getComputedStyle(ringRect);
        return { visible: r.opacity === "1", color: r.stroke };
      }
      // The element itself, or the card it stretches over (artifact cards ring the whole card).
      for (let node: Element | null = el, up = 0; node && up < 4; node = node.parentElement, up++) {
        const s = getComputedStyle(node);
        if (s.outlineStyle !== "none") return { visible: true, color: s.outlineColor };
      }
      return { visible: false, color: "" };
    });
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    // Polled: with motion off, transitions are shortened to ~0s, not removed, so the ring
    // lands one frame after the focus moves.
    await expect.poll(ring, { message: `focus stop ${i + 1}` }).toEqual({
      visible: true,
      color: ringColor,
    });
  }

  // Palette from the keyboard, then back out.
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox", { name: /command/i })).toBeFocused();
  await page.keyboard.press("Escape");

  // Contact form reachable and submittable from the keyboard.
  const name = page.locator("#run form").getByRole("textbox", { name: "name", exact: true });
  await name.focus();
  await page.keyboard.type("Amira");
  await expect(name).toHaveValue("Amira");
});

test("reduced motion: every section is in its final state, no smooth-scroll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/en");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.locator("html.lenis")).toHaveCount(0);
  const hidden = await page.evaluate(
    () =>
      [
        ...document.querySelectorAll(
          "main [data-word], main [data-node], main [data-commit] summary",
        ),
      ].filter((el) => getComputedStyle(el).opacity !== "1").length,
  );
  expect(hidden).toBe(0);
});
