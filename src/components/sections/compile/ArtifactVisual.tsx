"use client";

import Image from "next/image";
import { useId, type RefObject } from "react";
import type { ArtifactView } from "./types";

/** Card visual width: 1 column on phones, ~2 at tablet, 3 × ~390px from 1180px. */
const SIZES = "(min-width: 1180px) 400px, (min-width: 768px) 50vw, 100vw";

/**
 * The screenshot area of an artifact card. With screenshots: cover image, and on hover the
 * second image (or the muted loop) slides in. Without: a generated SVG pattern + monogram
 * (TODO(rayen) in projects.ts), whose pattern pans on hover. Hover effects are CSS transforms
 * on `group-hover/card`, so they cost nothing until used and vanish with motion off.
 */
export function ArtifactVisual({
  artifact,
  videoRef,
}: {
  artifact: ArtifactView;
  /** Played/paused by the card (the stretched link sits on top of this area). */
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const [cover, hover] = artifact.images;

  return (
    <div className="relative h-[220px] overflow-hidden border-b border-line bg-visual-base">
      {cover ? (
        <>
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes={SIZES}
            className="object-cover object-top transition-transform duration-500 ease-out group-hover/card:-translate-y-2"
          />
          {hover && !artifact.loop && (
            <Image
              src={hover.src}
              alt=""
              fill
              sizes={SIZES}
              className="translate-y-4 object-cover object-top opacity-0 transition duration-500 ease-out group-hover/card:translate-y-0 group-hover/card:opacity-100"
            />
          )}
          {artifact.loop && (
            <video
              ref={videoRef}
              src={artifact.loop}
              muted
              loop
              playsInline
              preload="none"
              aria-hidden="true"
              className="absolute inset-0 size-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
            />
          )}
        </>
      ) : (
        <Placeholder monogram={artifact.monogram} variant={artifact.pattern} />
      )}
    </div>
  );
}

/** Four generated patterns (mockup: diagonal stripes, dot grid, rules, graph paper). */
function Placeholder({ monogram, variant }: { monogram: string; variant: number }) {
  const id = useId().replace(/:/g, "");

  const pattern = [
    <pattern
      key="0"
      id={id}
      width="24"
      height="24"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="12" height="24" fill="var(--surface-2)" />
    </pattern>,
    <pattern key="1" id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="var(--line)" />
    </pattern>,
    <pattern key="2" id={id} width="18" height="18" patternUnits="userSpaceOnUse">
      <rect width="18" height="1" fill="var(--surface-2)" />
    </pattern>,
    <pattern key="3" id={id} width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" fill="none" stroke="var(--surface-2)" strokeWidth="2" />
    </pattern>,
  ][variant % 4];

  return (
    <div aria-hidden="true" className="absolute inset-0">
      {/* Oversized so it can pan on hover without showing an edge. */}
      <svg className="absolute -inset-6 size-[calc(100%+3rem)] transition-transform duration-700 ease-out group-hover/card:-translate-x-4 group-hover/card:-translate-y-4">
        <defs>{pattern}</defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-[72px] leading-none font-semibold tracking-[-0.02em] text-line transition-transform duration-500 ease-out select-none group-hover/card:scale-[1.04]">
        {monogram}
      </span>
    </div>
  );
}
