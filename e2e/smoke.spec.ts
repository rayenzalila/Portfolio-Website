import { expect, test } from "@playwright/test";
import { open, ready, setMotion } from "./helpers";

/** The release checklist in one file: the paths a visitor hits first. */

for (const { locale, title, rail } of [
  { locale: "en", title: /Rayen Zalila/, rail: "Compiler stages" },
  { locale: "fr", title: /Rayen Zalila/, rail: /étapes/i },
]) {
  test(`home loads in ${locale}`, async ({ page }) => {
    const res = await page.goto(`/${locale}`);
    expect(res?.status()).toBe(200);
    await ready(page);
    await expect(page).toHaveTitle(title);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: rail })).toBeVisible();
    for (const id of ["source", "lex", "parse", "compile", "link", "run"]) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });
}

test("theme toggle persists across a reload and a language switch", async ({ page }) => {
  await setMotion(page, "off");
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/en");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "ink");

  await page.getByRole("button", { name: /Switch theme/ }).click();
  await expect(html).toHaveAttribute("data-theme", "paper");

  await page.reload();
  await ready(page);
  await expect(html).toHaveAttribute("data-theme", "paper");

  await open(page, "/fr");
  await expect(html).toHaveAttribute("data-theme", "paper");
  await page.getByRole("button", { name: /Changer de thème/ }).click();
  await expect(html).toHaveAttribute("data-theme", "ink");
});

test("command palette opens and searches", async ({ page }) => {
  await setMotion(page, "off");
  await open(page, "/en");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: /command/i });
  await expect(input).toBeFocused();
  await input.fill("unilane");
  await expect(page.getByRole("option").first()).toContainText("Unilane");
});

test("every project page renders, in both languages", async ({ page }) => {
  await setMotion(page, "off");
  for (const path of ["/en/work/freeness", "/fr/work/vitanova", "/en/work/bi-pipeline"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await ready(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main ol li").first()).toBeVisible();
  }
});

test("contact form shows validation errors", async ({ page }) => {
  await setMotion(page, "off");
  await open(page, "/en#run");
  const form = page.locator("#run form");
  await form.getByRole("button", { name: /execute/ }).click();
  await expect(form.getByRole("textbox", { name: "name", exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(form).toContainText("name: at least 2 characters");
});

test("share images answer 200 on the first request", async ({ request }) => {
  for (const path of [
    "/en/opengraph-image/card",
    "/fr/opengraph-image/card",
    "/en/work/freeness/opengraph-image/card",
    "/fr/work/bi-pipeline/opengraph-image/card",
  ]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  }
});

test.describe("no horizontal overflow", () => {
  for (const width of [360, 768, 1280, 1920]) {
    test(`at ${width}px, every page type, both locales`, async ({ page }) => {
      await setMotion(page, "off");
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        "/en",
        "/fr",
        "/en/work/unilane",
        "/fr/work/bi-pipeline",
        "/fr/cv",
        "/en/nope",
      ]) {
        await open(page, path);
        const { scroll, client, culprit } = await page.evaluate(() => {
          const root = document.documentElement;
          const wide = [...document.querySelectorAll("body *")].find(
            (el) => el.getBoundingClientRect().right > root.clientWidth + 1,
          );
          return {
            scroll: root.scrollWidth,
            client: root.clientWidth,
            culprit: wide ? `${wide.tagName}.${wide.className}`.slice(0, 120) : "",
          };
        });
        expect(scroll, `${path} @${width}: ${culprit}`).toBeLessThanOrEqual(client);
      }
    });
  }
});

test("phones: GSAP waits for the first scroll, then the sections animate", async ({ page }) => {
  await setMotion(page, "on");
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/en");
  await page.waitForTimeout(800);
  const gsapRan = () =>
    page.evaluate(() => !!document.querySelector<HTMLElement>("#lex [data-word]")?.style.opacity);
  expect(await gsapRan(), "GSAP set up before any interaction").toBe(false);
  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, 300);
  await expect.poll(gsapRan, { timeout: 10_000 }).toBe(true);
});
