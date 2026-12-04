import { expect, test, type Page } from "@playwright/test";
import { cv } from "../src/data/cv";
import { open } from "./helpers";

/** The visible sheet (React can leave a hidden, already-swapped copy of a streamed boundary). */
const sheet = (page: Page) => page.locator("article.rz-sheet:visible");

test("cv: same sections and bullets as the PDFs, no profile, no business role", async ({
  page,
}) => {
  for (const lang of ["en", "fr"] as const) {
    await open(page, `/en/cv?lang=${lang}`);
    const s = sheet(page);
    await expect(s.getByRole("heading", { level: 1 })).toHaveText("Rayen Zalila");
    await expect(s.getByRole("heading", { level: 2 })).toHaveText(
      cv[lang].sections.map((x) => x.title),
    );
    const bullets = cv[lang].sections.flatMap((x) =>
      x.kind === "entries"
        ? x.entries.flatMap((e) => e.bullets)
        : x.kind === "projects"
          ? x.projects.flatMap((p) => p.bullets)
          : [],
    );
    await expect(s.locator(".rz-sheet-bullets li")).toHaveCount(bullets.length);
    await expect(s).not.toContainText(/Business Development|Profile|Profil\b/);
  }
});

test("cv: EN | FR switches only the CV, in the URL, with lang on the sheet", async ({ page }) => {
  await open(page, "/en/cv");
  await expect(sheet(page)).toHaveAttribute("lang", "en");
  await expect(sheet(page).getByRole("heading", { level: 2 }).first()).toHaveText("Education");

  await page.getByRole("link", { name: /^FR/ }).click();
  await expect(page).toHaveURL(/\/en\/cv\?lang=fr$/);
  await expect(sheet(page)).toHaveAttribute("lang", "fr");
  await expect(sheet(page).getByRole("heading", { level: 2 }).first()).toHaveText("Formation");
  // The site itself stays English.
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: /^Download PDF/ })).toHaveAttribute(
    "href",
    "/cv/rayen-zalila-cv-fr.pdf",
  );
  await expect(page.getByRole("link", { name: /^FR/ })).toHaveAttribute("aria-current", "true");

  // A shared link opens straight on the chosen CV, in a site of the other language.
  await open(page, "/fr/cv?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(sheet(page)).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: /^Télécharger le PDF/ })).toHaveAttribute(
    "href",
    "/cv/rayen-zalila-cv-en.pdf",
  );
  // An unknown value falls back to the site's language.
  await open(page, "/fr/cv?lang=de");
  await expect(sheet(page)).toHaveAttribute("lang", "fr");
});

test("cv: every link is clickable and points where the PDF does", async ({ page, request }) => {
  for (const lang of ["en", "fr"]) {
    await open(page, `/en/cv?lang=${lang}`);
    const links = await sheet(page)
      .locator("a")
      .evaluateAll((as) =>
        as.map((a) => [
          a.getAttribute("href"),
          a.getAttribute("target"),
          getComputedStyle(a).textDecorationLine,
        ]),
      );
    expect(links).toEqual(
      [
        ["mailto:rayenzalila@gmail.com", null],
        [`/${lang}`, null],
        ["https://www.linkedin.com/in/rayen-zalila/", "_blank"],
        ["https://github.com/rayenzalila", "_blank"],
        ["https://freeness.tn", "_blank"],
        [`/${lang}/work/unilane`, null],
        [`/${lang}`, null],
        [`/${lang}/work/vitanova`, null],
        [`/${lang}/work/bi-pipeline`, null],
      ].map((link) => [...link, "underline"]),
    );
    for (const [href] of links) {
      if (href!.startsWith("/")) expect((await request.get(href!)).status(), href!).toBe(200);
    }
  }
});

test("cv: both PDFs are served, and the hero menu and contact row link to them and to /cv", async ({
  page,
  request,
}) => {
  for (const lang of ["en", "fr"]) {
    const res = await request.get(`/cv/rayen-zalila-cv-${lang}.pdf`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/pdf");
  }
  await open(page, "/en");
  for (const scope of ["#cv-menu", "#run"]) {
    const links = page.locator(scope).locator("a");
    const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs, scope).toEqual(
      expect.arrayContaining([
        "/cv/rayen-zalila-cv-en.pdf",
        "/cv/rayen-zalila-cv-fr.pdf",
        "/en/cv",
      ]),
    );
  }
});

test("cv: print is the sheet alone, black on white, one A4 page", async ({ page }) => {
  for (const lang of ["en", "fr"]) {
    await open(page, `/fr/cv?lang=${lang}`);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("header[data-topbar]")).toBeHidden();
    await expect(page.getByRole("link", { name: /^Télécharger le PDF/ })).toBeHidden();
    const colors = await sheet(page).evaluate((el) => {
      const cs = getComputedStyle(el);
      return [cs.color, cs.backgroundColor, cs.width];
    });
    expect(colors.slice(0, 2)).toEqual(["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages, lang).toHaveLength(1);
    await page.emulateMedia({ media: "screen" });
  }
});
