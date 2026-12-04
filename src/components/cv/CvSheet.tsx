import { Fragment, type ReactNode } from "react";
import {
  SITE,
  type Cv,
  type CvBullet,
  type CvLang,
  type CvSection,
  type CvSegment,
} from "@/data/cv";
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
              <SheetLink href={link.href} lang={lang}>
                {link.text}
              </SheetLink>
            </li>
          ))}
        </ul>
      </header>
      {cv.sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <SectionBody section={section} lang={lang} />
        </section>
      ))}
    </article>
  );
}

function SectionBody({ section, lang }: { section: CvSection; lang: CvLang }) {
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
                <span>{segments(e.subtitle, lang)}</span>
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
                  <h3>
                    {p.href ? (
                      <SheetLink href={p.href} lang={lang}>
                        {p.name}
                      </SheetLink>
                    ) : (
                      p.name
                    )}
                  </h3>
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
  // No-break spaces (French "clés :", "5 000") get a span too: the font draws them half an em
  // wide, the PDF sets them like any other space (.rz-nbsp in globals.css).
  return text.split(" ").flatMap((chunk, i) => [
    i > 0 && (
      <span key={`nbsp-${i}`} className="rz-nbsp">
        {" "}
      </span>
    ),
    <Fragment key={i}>{sentenceSpaced(chunk)}</Fragment>,
  ]);
}

function sentenceSpaced(text: string): ReactNode {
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

function segments(parts: CvSegment[], lang: CvLang): ReactNode {
  return parts.map((part, i) =>
    typeof part === "string" ? (
      <Fragment key={i}>{tex(part)}</Fragment>
    ) : (
      <SheetLink key={i} href={part.href} lang={lang}>
        {part.text}
      </SheetLink>
    ),
  );
}

/** Letters that hang below the baseline: TeX's \underline then draws its rule under them. */
const DESCENDER = /[gjpqy]/;

/**
 * A link on the sheet, underlined as in the PDF. Links to this site become paths and open in the
 * same tab (the bare domain goes to the home page in the CV's language); mailto: is left alone;
 * every other site opens in a new tab.
 */
function SheetLink({ href, lang, children }: { href: string; lang: CvLang; children: string }) {
  const className = DESCENDER.test(children) ? "rz-deep" : undefined;
  if (href === SITE || href.startsWith(`${SITE}/`)) {
    return (
      <a href={href.slice(SITE.length) || `/${lang}`} className={className}>
        {children}
      </a>
    );
  }
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={className}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      {children}
    </a>
  );
}
