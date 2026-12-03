import localFont from "next/font/local";

/**
 * Self-hosted fonts. next/font/local serves the files from our own domain (no request to
 * Fontshare at runtime), preloads them and generates a size-matched fallback to avoid layout shift.
 * The Fontshare files already only contain Latin + Latin Extended glyphs, so French accents
 * are covered without extra subsetting.
 */
export const clashDisplay = localFont({
  src: "../fonts/ClashDisplay-Variable.woff2",
  variable: "--font-clash",
  weight: "200 700",
  display: "swap",
});

export const generalSans = localFont({
  // Upright only: the site sets no italic text (the italic file was a 40 KB preload for nothing).
  src: "../fonts/GeneralSans-Variable.woff2",
  weight: "200 700",
  variable: "--font-general",
  display: "swap",
});

/**
 * Geist Mono (SIL OFL, see fonts/og/GEIST-OFL.txt), variable, subset to Latin + Latin Extended-A,
 * punctuation and the symbols the site uses: 37 KB instead of the package's 71 KB. Regenerate
 * from node_modules/geist (or the Geist release) with fonttools' pyftsubset if new symbols
 * are added. Exposes the CSS variable `--font-geist-mono`.
 */
export const geistMono = localFont({
  src: "../fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: false,
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Roboto Mono",
    "Menlo",
    "Monaco",
    "Liberation Mono",
    "DejaVu Sans Mono",
    "Courier New",
    "monospace",
  ],
});

export const fontVariables = [clashDisplay.variable, generalSans.variable, geistMono.variable].join(
  " ",
);
