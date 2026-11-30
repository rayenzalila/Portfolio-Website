import { GeistMono } from "geist/font/mono";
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
  src: [
    { path: "../fonts/GeneralSans-Variable.woff2", weight: "200 700", style: "normal" },
    { path: "../fonts/GeneralSans-VariableItalic.woff2", weight: "200 700", style: "italic" },
  ],
  variable: "--font-general",
  display: "swap",
});

/** Exposes the CSS variable `--font-geist-mono`. */
export const geistMono = GeistMono;

export const fontVariables = [clashDisplay.variable, generalSans.variable, geistMono.variable].join(
  " ",
);
