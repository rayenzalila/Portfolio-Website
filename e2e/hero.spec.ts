import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [1280, 1536, 1920] as const;

async function setMotion(page: Page, motion: "on" | "off") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("rz-motion", m);
    } catch {}
  }, motion);
}

/** Geometry of the hero in its current state. */
function heroMetrics(page: Page) {
  return page.evaluate(() => {
    const rect = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const h1 = document.querySelector("h1")!;
    const topbarInner = document.querySelector("[data-topbar] > div")!;
    const pad = (el: Element) => parseFloat(getComputedStyle(el).paddingLeft);
    const bar = topbarInner.getBoundingClientRect();
    return {
      vw: window.innerWidth,
      docWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      fontPx: parseFloat(getComputedStyle(h1).fontSize),
      h1Overflow: h1.scrollWidth - h1.clientWidth,
      dotRight: rect('[data-hero-word="dot"]').right,
      editorLeft: rect("[data-hero-editor]").left,
      hero: { left: rect("#source").left, right: rect("#source").right },
      lex: { left: rect("#lex").left, right: rect("#lex").right },
      bar: { left: bar.left + pad(topbarInner), right: bar.right - pad(topbarInner) },
    };
  });
}

for (const width of WIDTHS) {
  test(`hero layout at ${width}px: shared edges, name fits, _ clear of the editor`, async ({
    page,
  }) => {
    await setMotion(page, "off");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    await page.evaluate(() => document.fonts.ready);
    const m = await heroMetrics(page);
    console.log(width, `name ${m.fontPx}px = ${((m.fontPx / m.vw) * 100).toFixed(1)}vw`, {
      gapToEditor: Math.round(m.editorLeft - m.dotRight),
    });

    expect(m.docWidth).toBeLessThanOrEqual(m.clientWidth); // no horizontal scroll
    expect(Math.abs(m.hero.left - m.lex.left)).toBeLessThan(1);
    expect(Math.abs(m.hero.right - m.lex.right)).toBeLessThan(1);
    expect(Math.abs(m.hero.left - m.bar.left)).toBeLessThan(1);
    expect(Math.abs(m.hero.right - m.bar.right)).toBeLessThan(1);
    expect(m.h1Overflow).toBeLessThanOrEqual(0);
    expect(m.editorLeft - m.dotRight).toBeGreaterThanOrEqual(56); // at least the grid gap
  });
}

test("mobile 360px: no horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/en");
  await page.waitForTimeout(2200);
  const m = await heroMetrics(page);
  expect(m.docWidth).toBeLessThanOrEqual(m.clientWidth);
  expect(m.h1Overflow).toBeLessThanOrEqual(0);
});

test.describe("scroll sequence (motion on)", () => {
  test.beforeEach(async ({ page }) => {
    await setMotion(page, "on");
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("plays once: locks in the final state without a scroll jump", async ({ page }) => {
    await page.goto("/en");
    await page.waitForTimeout(2200); // load sequence done
    await expect(page.locator(".pin-spacer")).toHaveCount(1);

    // Record #lex's position every frame across the lock.
    await page.evaluate(() => {
      const w = window as unknown as { samples: { top: number; spacer: boolean }[] };
      w.samples = [];
      const loop = () => {
        w.samples.push({
          top: document.getElementById("lex")!.getBoundingClientRect().top,
          spacer: !!document.querySelector(".pin-spacer"),
        });
        if (w.samples.length < 400) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });
    await page.mouse.move(640, 400);
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(40);
    }
    await expect(page.locator(".pin-spacer")).toHaveCount(0, { timeout: 5000 });
    await page.waitForTimeout(500);

    const samples = await page.evaluate(
      () => (window as unknown as { samples: { top: number; spacer: boolean }[] }).samples,
    );
    const flip = samples.findIndex((s, i) => i > 0 && samples[i - 1].spacer && !s.spacer);
    expect(flip).toBeGreaterThan(0);
    // The pin distance is ~680px: a jump would show up as a huge one-frame delta.
    expect(Math.abs(samples[flip].top - samples[flip - 1].top)).toBeLessThan(40);

    // Back to the top: still the finished layout, nothing reverses or replays.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.wheel(0, -3000);
    await page.waitForTimeout(1500);
    const state = await page.evaluate(() => {
      const op = (sel: string) => getComputedStyle(document.querySelector(sel)!).opacity;
      return {
        y: window.scrollY,
        editor: document.querySelector<HTMLElement>("[data-hero-editor]")!.style.opacity,
        word: op('[data-hero-word="first"]'),
        subtitle: op("[data-hero-reveal]"),
      };
    });
    expect(state.y).toBe(0);
    expect(state).toMatchObject({ editor: "0.45", word: "1", subtitle: "1" });
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
  });

  test("a refresh mid-sequence starts again at the top, in the editor state", async ({ page }) => {
    await page.goto("/en");
    await page.waitForTimeout(2200);
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(500);
    await page.reload();
    await page.waitForTimeout(2200);
    const state = await page.evaluate(() => ({
      y: window.scrollY,
      word: getComputedStyle(document.querySelector('[data-hero-word="first"]')!).opacity,
    }));
    expect(state).toEqual({ y: 0, word: "0" });
    await expect(page.locator(".pin-spacer")).toHaveCount(1);
  });

  test("a #section URL jumps straight to the final state", async ({ page }) => {
    await page.goto("/en#lex");
    await page.waitForTimeout(1500);
    await expect(page.locator(".pin-spacer")).toHaveCount(0);
    const state = await page.evaluate(() => ({
      lexTop: Math.round(document.getElementById("lex")!.getBoundingClientRect().top),
      editor: document.querySelector<HTMLElement>("[data-hero-editor]")!.style.opacity,
    }));
    expect(state.editor).toBe("0.45");
    expect(state.lexTop).toBeLessThan(200); // landed on #lex, under the top bar
  });
});
