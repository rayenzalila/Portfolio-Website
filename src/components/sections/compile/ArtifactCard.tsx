"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { Link } from "@/i18n/navigation";
import type { StackToken } from "@/lib/stack";
import { projectHref } from "../parse/types";
import { ArtifactVisual } from "./ArtifactVisual";
import type { ArtifactView } from "./types";

/** Literal class names so Tailwind sees them. */
export const TOKEN_CLASS: Record<StackToken, string> = {
  fn: "text-fn",
  kw: "text-kw",
  str: "text-str",
  num: "text-num",
  cm: "text-cm",
};

const CARD_TAGS = 4;
const SEP = "  ·  ";

export function StatusBadge({ artifact }: { artifact: ArtifactView }) {
  const t = useTranslations("compile");
  const building = artifact.status === "in-build";
  return (
    <span data-status className={building ? "text-num" : "text-str"}>
      <span className="sr-only">{t("status")}: </span>
      <span aria-hidden="true">{building ? "◐" : "✓"} </span>
      {artifact.statusLabel}
    </span>
  );
}

/**
 * A featured project as a build output: header (artifact · target · status), visual, meta,
 * pitch, stack tags, link to the build log. The whole card is clickable (stretched link);
 * the focus ring is drawn on the card.
 */
export function ArtifactCard({ artifact }: { artifact: ArtifactView }) {
  const t = useTranslations("compile");
  const shown = artifact.stack.slice(0, CARD_TAGS);
  const rest = artifact.stack.slice(CARD_TAGS);
  const enabled = useMotionEnabled();
  const videoRef = useRef<HTMLVideoElement>(null);

  // The optional loop plays only while the card is hovered, and never with motion off.
  const loopHandlers = artifact.loop
    ? {
        onPointerEnter: () => {
          if (enabled) void videoRef.current?.play().catch(() => {});
        },
        onPointerLeave: () => videoRef.current?.pause(),
      }
    : {};

  return (
    <article
      data-card
      {...loopHandlers}
      className="group/card relative flex h-full flex-col overflow-hidden rounded-[14px] border border-line bg-surface outline-offset-[3px] outline-signal-fg transition-colors duration-300 hover:border-signal has-[a:focus-visible]:border-signal has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-solid"
    >
      <header className="relative flex justify-between gap-3 border-b border-line px-4 py-3 font-mono text-micro whitespace-nowrap text-muted">
        <span className="min-w-0 truncate">artifact: {artifact.slug}</span>
        <span className="shrink-0">
          <StatusBadge artifact={artifact} />
        </span>

        {/* Build sequence line (GSAP, once per page load). Hidden in the final state. */}
        <span
          data-build-line
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-[3px] origin-left bg-signal opacity-0"
        />
        {/* Hover: a fake build progress runs across the header (mockup, first card). */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-[3px] bg-line opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 group-has-[a:focus-visible]/card:opacity-100"
        >
          <span className="block h-full origin-left scale-x-0 bg-signal transition-transform duration-[1.4s] ease-[cubic-bezier(0.3,0.7,0.2,1)] group-hover/card:scale-x-100 group-has-[a:focus-visible]/card:scale-x-100" />
        </span>
      </header>

      <ArtifactVisual artifact={artifact} videoRef={videoRef} />

      <div className="flex flex-1 flex-col p-5">
        {/* Mockup meta line: target · year · role. */}
        <p className="mb-2 font-mono text-micro text-cm">
          target: {artifact.targetCode}
          <span aria-hidden="true">{SEP}</span>
          <span className="sr-only">, </span>
          {artifact.year}
          <span aria-hidden="true">{SEP}</span>
          <span className="sr-only">, </span>
          {artifact.roleShort}
        </p>
        <h3 className="mb-2 font-display text-[26px] leading-[1.15] font-semibold tracking-[-0.01em]">
          {artifact.name}
        </h3>
        <p className="mb-4 text-[15px] leading-[1.55] text-fg-2">{artifact.oneLiner}</p>

        <ul
          aria-label={t("stackLabel")}
          className="mb-[18px] flex flex-wrap gap-1.5 font-mono text-micro"
        >
          {shown.map((tag) => (
            <li
              key={tag.id}
              className={`rounded border border-line px-2 py-1 ${TOKEN_CLASS[tag.token]}`}
            >
              {tag.label}
            </li>
          ))}
          {rest.length > 0 && (
            <li className="rounded border border-dashed border-line px-2 py-1 text-cm">
              <span aria-hidden="true">+{rest.length}</span>
              <span className="sr-only">{rest.map((tag) => tag.label).join(", ")}</span>
            </li>
          )}
        </ul>

        <Link
          href={projectHref(artifact.slug)}
          className="mt-auto self-start font-mono text-label text-signal-fg after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          {t("readLog")}
          <span className="sr-only"> — {artifact.name}</span>
          <span
            aria-hidden="true"
            className="ml-1 inline-block transition-transform duration-200 group-hover/card:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}
