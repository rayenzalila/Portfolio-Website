import { Fragment, type ReactNode } from "react";
import type { Cv, CvBullet, CvLang, CvSection, CvSegment } from "@/data/cv";
import { cn } from "@/lib/cn";
import { lmRoman, lmRomanCaps, lmRomanName } from "./fonts";

/**
 * The CV as a white A4 sheet in the style of Jake's Resume (the LaTeX template of the PDFs).
 * Geometry comes from the PDF itself, in points: globals.css (.rz-sheet) sizes everything in
 * `--pt`, which is exactly 1pt at A4 width, so on a desktop screen and in print the sheet
 * lays out like the PDF. Narrower screens shrink --pt to a readable floor and let lines wrap.
 *
 * Semantic on purpose (ATS, SEO, screen readers): h1 name, h2 sections, h3 entries, real
 * lists and links. `lang` is the CV's language, which can differ from the site's.
 */
export function CvSheet({ cv, lang }: { cv: Cv; lang: CvLang }) {
  return (
    <article
      lang={lang}
      className={cn("rz-sheet", lmRoman.variable, lmRomanName.variable, lmRomanCaps.variable)}
    >
      <header>
        <h1 className="rz-sheet-name">{cv.name}</h1>
        <ul className="rz-sheet-links">
          {cv.links.map((link, i) => (
            <li key={link.href}>
              {i > 0 && <span aria-hidden="true"> | </span>}
              <a href={link.href}>{link.text}</a>
            </li>
          ))}
        </ul>
      </header>
      {cv.sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <SectionBody section={section} />
        </section>
      ))}
    </article>
  );
}

function SectionBody({ section }: { section: CvSection }) {
  switch (section.kind) {
    case "entries":
      return (
        <ul className="rz-sheet-list">
          {section.entries.map((e) => (
            <li key={e.title} className="rz-sheet-entry">
              <div className="rz-sheet-row rz-sheet-row-1">
                <h3>{e.title}</h3>
                <span>{tex(e.titleRight)}</span>
              </div>
              <div className="rz-sheet-row rz-sheet-row-2">
                <span>{segments(e.subtitle)}</span>
                <span>{tex(e.subtitleRight)}</span>
              </div>
              <Bullets items={e.bullets} />
            </li>
          ))}
        </ul>
      );
    case "projects":
      return (
        <ul className="rz-sheet-list">
          {section.projects.map((p) => (
            <li key={p.name} className="rz-sheet-project">
              <div className="rz-sheet-row rz-sheet-row-p">
                <div>
                  <h3>{p.href ? <a href={p.href}>{p.name}</a> : p.name}</h3>
                  <span aria-hidden="true"> | </span>
                  <em>{p.stack}</em>
                </div>
                <span>{tex(p.date)}</span>
              </div>
              <Bullets items={p.bullets} />
            </li>
          ))}
        </ul>
      );
    case "skills":
      return (
        <ul className="rz-sheet-list rz-sheet-skills">
          {section.rows.map((row) => (
            <li key={row.label}>
              <strong>{row.label}</strong>
              {tex(row.value)}
            </li>
          ))}
        </ul>
      );
  }
}

function Bullets({ items }: { items: CvBullet[] }) {
  return (
    <ul className="rz-sheet-bullets">
      {items.map((item) => {
        const text = typeof item === "string" ? item : item.text;
        const tight = typeof item !== "string" && item.tight;
        return (
          <li key={text} className={tight ? "rz-tight" : undefined}>
            {tex(text)}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The space after a sentence-ending "." or ":" — unless it follows a capital, closing brackets
 * aside — is wider in TeX (non-French spacing: "Sep. 2024", "coursework: SOA"). Those spaces
 * get a span (.rz-sp in globals.css) so dates and lines keep the PDF's widths.
 */
const SENTENCE_SPACE = /(?<![A-ZÀ-Ý]\)*)([.:?!]\)*) (?=\S)/;

function tex(text: string): ReactNode {
  const parts = text.split(SENTENCE_SPACE);
  if (parts.length === 1) return text;
  // split() keeps the captured punctuation: [before, punct, after, punct, after, …]
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) out.push(parts[i]);
    else
      out.push(
        parts[i],
        <span key={i} className="rz-sp">
          {" "}
        </span>,
      );
  }
  return out;
}

function segments(parts: CvSegment[]): ReactNode {
  return parts.map((part, i) =>
    typeof part === "string" ? (
      <Fragment key={i}>{tex(part)}</Fragment>
    ) : (
      <a key={i} href={part.href}>
        {part.text}
      </a>
    ),
  );
}
