import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cv, CV_LANGS, type Cv, type CvLang } from "./cv";

/**
 * cv.ts must say exactly what the PDFs say. The PDFs are built from cv-source/*.tex, so this
 * reads the .tex files (Jake's Resume macros) and compares every section, heading, bullet,
 * skill line and link with the data. Edit one without the other and this fails.
 */

/** Reads `count` brace-balanced arguments starting at `from`. */
function readArgs(src: string, from: number, count: number): { args: string[]; end: number } {
  const args: string[] = [];
  let i = from;
  while (args.length < count) {
    while (/\s/.test(src[i])) i++;
    if (src[i] !== "{") throw new Error(`expected { at ${i}: ${src.slice(i, i + 40)}`);
    let depth = 0;
    const start = i + 1;
    for (; i < src.length; i++) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}" && --depth === 0) break;
    }
    args.push(src.slice(start, i));
    i++;
  }
  return { args, end: i };
}

/** LaTeX → the plain text the PDF shows. */
function plain(tex: string): string {
  let s = tex;
  // \href{url}{text} → text (repeat for nesting)
  for (let guard = 0; s.includes("\\href{") && guard < 20; guard++) {
    const at = s.indexOf("\\href{");
    const { args, end } = readArgs(s, at + 5, 2);
    s = s.slice(0, at) + args[1] + s.slice(end);
  }
  return norm(
    s
      .replace(/\\(textbf|textit|emph|underline)\{/g, "{")
      .replace(/\\(small|scshape|Huge|large)\b/g, "")
      .replace(/\$\|\$/g, "|")
      .replace(/\\&/g, "&")
      .replace(/--/g, "–")
      .replace(/'/g, "’")
      .replace(/[{}]/g, ""),
  );
}

/** Spacing doesn't matter (cv.ts uses no-break spaces where the .tex has plain ones). */
const norm = (s: string) => s.replace(/[\s ]+/g, " ").trim();

function hrefs(tex: string): string[] {
  return [...tex.matchAll(/\\href\{([^}]*)\}/g)].map((m) => m[1]);
}

/** The .tex, flattened to the lines a reader sees, in order. */
function fromTex(lang: CvLang): { lines: string[]; links: string[] } {
  const src = readFileSync(join(process.cwd(), "cv-source", `rayen-zalila-cv-${lang}.tex`), "utf8");
  const body = src
    .slice(src.indexOf("\\begin{document}"))
    .split("\n")
    .filter((l) => !l.trim().startsWith("%"))
    .join("\n");
  const lines: string[] = [];
  const re = /\\(section|resumeSubheading|resumeProjectHeading|resumeItem|textbf)\b/g;
  let inSkills = false;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    const kind = m[1];
    const at = m.index + m[0].length;
    if (kind === "section") {
      const { args, end } = readArgs(body, at, 1);
      lines.push(`section: ${plain(args[0])}`);
      inSkills = /skills|compétences/i.test(args[0]);
      re.lastIndex = end;
    } else if (kind === "resumeSubheading") {
      const { args, end } = readArgs(body, at, 4);
      lines.push(`entry: ${args.map(plain).join(" / ")}`);
      re.lastIndex = end;
    } else if (kind === "resumeProjectHeading") {
      const { args, end } = readArgs(body, at, 2);
      lines.push(`project: ${args.map(plain).join(" / ")}`);
      re.lastIndex = end;
    } else if (kind === "resumeItem") {
      const { args, end } = readArgs(body, at, 1);
      lines.push(`item: ${plain(args[0])}`);
      re.lastIndex = end;
    } else if (inSkills) {
      const { args, end } = readArgs(body, at, 2);
      lines.push(`skill: ${plain(args[0] + args[1])}`);
      re.lastIndex = end;
    }
  }
  return { lines, links: hrefs(body) };
}

/** cv.ts, flattened the same way. */
function fromData(data: Cv): { lines: string[]; links: string[] } {
  const lines: string[] = [];
  const links = data.links.map((l) => l.href);
  const text = (parts: (string | { text: string; href: string })[]) =>
    parts.map((p) => (typeof p === "string" ? p : (links.push(p.href), p.text))).join("");
  const item = (b: string | { text: string }) =>
    `item: ${norm(typeof b === "string" ? b : b.text)}`;
  for (const section of data.sections) {
    lines.push(`section: ${norm(section.title)}`);
    if (section.kind === "entries") {
      for (const e of section.entries) {
        const cells = [e.title, e.titleRight, text(e.subtitle), e.subtitleRight];
        lines.push(`entry: ${cells.map(norm).join(" / ")}`);
        lines.push(...e.bullets.map(item));
      }
    } else if (section.kind === "projects") {
      for (const p of section.projects) {
        if (p.href) links.push(p.href);
        lines.push(`project: ${norm(`${p.name} | ${p.stack}`)} / ${norm(p.date)}`);
        lines.push(...p.bullets.map(item));
      }
    } else {
      lines.push(...section.rows.map((r) => `skill: ${norm(r.label + r.value)}`));
    }
  }
  return { lines, links };
}

describe("cv.ts matches the LaTeX sources of the PDFs", () => {
  for (const lang of CV_LANGS) {
    it(`${lang}: same sections, headings, bullets and skills, in order`, () => {
      expect(fromData(cv[lang]).lines).toEqual(fromTex(lang).lines);
    });

    it(`${lang}: same links`, () => {
      expect(fromData(cv[lang]).links.sort()).toEqual(fromTex(lang).links.sort());
    });
  }

  it("names the same person with the same contact line in both languages", () => {
    expect(cv.fr.name).toBe(cv.en.name);
    expect(cv.fr.links).toEqual(cv.en.links);
  });
});
