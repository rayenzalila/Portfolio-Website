import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { highlight, type SyntaxRole } from "@/lib/lexer/highlight";

/**
 * Shared Open Graph card, 1200×630, Ink theme: an editor window with a file tab, a zl snippet
 * coloured by the real lexer, the title in Clash Display and a status bar.
 *
 * next/og (Satori) can't read woff2 or variable fonts, so src/fonts/og/ holds static TTF
 * instances cut from the same Fontshare files (Clash Display 600, General Sans 400), plus
 * Geist Mono's TTFs copied from the geist package (SIL OFL, see GEIST-OFL.txt).
 */

export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  bg: "#0C0C0E",
  surface: "#141418",
  line: "#2A2A33",
  text: "#ECE9E2",
  text2: "#C9C5BD",
  muted: "#8A8794",
  gutter: "#4A4855",
  signal: "#FF4D2E",
};

const ROLE_COLOR: Record<SyntaxRole, string> = {
  kw: "#B48CFF",
  str: "#7FD48A",
  num: "#FFB547",
  fn: "#5EC8FF",
  cm: "#85828F",
  punct: C.text,
  plain: C.text,
};

/*
 * Fonts are read once, at module load (top-level await), as in the Next docs. They used to be
 * read lazily inside the render: with Cache Components the image routes are prerendered, and a
 * readFile during that render is "uncached IO", so the very first request of each cold server
 * failed with a 500 (DYNAMIC_SERVER_USAGE). The second one worked only because the promise was
 * already resolved in memory. Module-scope IO happens before the render and isn't tracked.
 * Each path is spelled out in full so the bundler only traces these four files.
 */
const [clash, general, mono, monoMedium] = await Promise.all([
  readFile(join(process.cwd(), "src/fonts/og/ClashDisplay-Semibold.ttf")),
  readFile(join(process.cwd(), "src/fonts/og/GeneralSans-Regular.ttf")),
  readFile(join(process.cwd(), "src/fonts/og/GeistMono-Regular.ttf")),
  readFile(join(process.cwd(), "src/fonts/og/GeistMono-Medium.ttf")),
]);
const FONTS: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"] = [
  { name: "Clash Display", data: clash, weight: 600, style: "normal" },
  { name: "General Sans", data: general, weight: 400, style: "normal" },
  { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
  { name: "Geist Mono", data: monoMedium, weight: 500, style: "normal" },
];

/** Cuts at a word boundary so long one-liners stay on two lines. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  // Prefer ending on a clause: "The copilot for X — one clear path…" → "The copilot for X."
  const clause = text.split(/\s[—:]\s|\s:\s/)[0];
  if (clause.length >= 30 && clause.length <= max) return `${clause.replace(/[.,;]$/, "")}.`;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export type OgCard = {
  /** File tab label, e.g. "rayen.zl" or "unilane.artifact". */
  tab: string;
  /** Right side of the tab bar, e.g. "// 03 — compile". */
  stage: string;
  /** zl source shown in the editor (5–7 lines). */
  source: string;
  title: string;
  subtitle: string;
  /** Left of the status bar, e.g. "open to opportunities". */
  status: string;
  /** Right of the status bar, e.g. "build ok". Geist Mono has no ✓/◐, so a dot carries the state. */
  build: string;
  building?: boolean;
};

export function renderOgCard(card: OgCard): ImageResponse {
  const lines = highlight(card.source);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 36,
        background: C.bg,
        backgroundImage: `linear-gradient(${C.line}33 1px, transparent 1px), linear-gradient(90deg, ${C.line}33 1px, transparent 1px)`,
        backgroundSize: "40px 40px",
        fontFamily: "Geist Mono",
        color: C.text,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          background: C.surface,
          border: `1px solid ${C.line}`,
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        {/* Tab bar */}
        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            justifyContent: "space-between",
            height: 54,
            borderBottom: `1px solid ${C.line}`,
            fontSize: 19,
          }}
        >
          <div style={{ display: "flex", alignItems: "stretch" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "0 26px",
                background: C.bg,
                borderTop: `3px solid ${C.signal}`,
                borderRight: `1px solid ${C.line}`,
                color: C.text,
              }}
            >
              <span style={{ color: C.muted }}>{"<"}</span>
              <span>rz</span>
              <span style={{ color: C.signal }}>/</span>
              <span style={{ color: C.muted }}>{">"}</span>
              <span style={{ marginLeft: 16 }}>{card.tab}</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", padding: "0 26px", color: C.muted }}>
            {card.stage}
          </div>
        </div>

        {/* Code */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "22px 30px 0",
            fontSize: 20,
            lineHeight: 1.5,
          }}
        >
          {lines.map((line, i) => (
            <div key={i} style={{ display: "flex", whiteSpace: "pre" }}>
              <span style={{ width: 44, color: C.gutter }}>{String(i + 1).padStart(2, " ")}</span>
              {line.map((seg, j) => (
                <span key={j} style={{ color: ROLE_COLOR[seg.role] }}>
                  {seg.text}
                </span>
              ))}
            </div>
          ))}
        </div>

        {/* Title */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            padding: "0 30px 26px 74px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "Clash Display",
              fontWeight: 600,
              fontSize: 86,
              lineHeight: 1,
              letterSpacing: "-0.03em",
            }}
          >
            {card.title}
            <span style={{ color: C.signal }}>.</span>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              maxWidth: 940,
              fontFamily: "General Sans",
              fontSize: 27,
              lineHeight: 1.35,
              color: C.text2,
            }}
          >
            {clip(card.subtitle, 110)}
          </div>
        </div>

        {/* Status bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 42,
            padding: "0 26px",
            borderTop: `1px solid ${C.line}`,
            background: C.bg,
            fontSize: 17,
            color: C.muted,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ color: "#7FD48A" }}>●</span>
            <span>{card.status}</span>
          </div>
          <div style={{ display: "flex", gap: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ color: card.building ? "#FFB547" : "#7FD48A" }}>●</span>
              <span>{card.build}</span>
            </div>
            <span style={{ color: C.text }}>Rayen Zalila</span>
          </div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: FONTS },
  );
}

/** zl identifier from a slug: "bi-pipeline" → "biPipeline". */
export function zlIdent(slug: string): string {
  return slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

export const zlString = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
