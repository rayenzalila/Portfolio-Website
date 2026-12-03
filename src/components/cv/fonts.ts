import localFont from "next/font/local";

/**
 * Latin Modern, the font of the LaTeX PDFs (lmodern package), self-hosted for the /cv sheet
 * only: these are imported by the sheet, so only /cv loads and preloads them. Subset to Latin +
 * Latin Extended (src/fonts/cv, GUST Font License). The same five faces the PDFs embed:
 * Roman 10 (regular, italic, bold) for text, Roman 12 Bold for the name, Roman Caps 10 for the
 * small-caps section titles.
 */
export const lmRoman = localFont({
  src: [
    { path: "../../fonts/cv/lmroman10-regular.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/cv/lmroman10-italic.woff2", weight: "400", style: "italic" },
    { path: "../../fonts/cv/lmroman10-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-cv",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Latin Modern Roman", "CMU Serif", "Georgia", "serif"],
});

export const lmRomanName = localFont({
  src: "../../fonts/cv/lmroman12-bold.woff2",
  weight: "700",
  variable: "--font-cv-name",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Latin Modern Roman", "CMU Serif", "Georgia", "serif"],
});

export const lmRomanCaps = localFont({
  src: "../../fonts/cv/lmromancaps10-regular.woff2",
  weight: "400",
  variable: "--font-cv-caps",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Latin Modern Roman", "CMU Serif", "Georgia", "serif"],
});
