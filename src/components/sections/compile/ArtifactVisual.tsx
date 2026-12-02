"use client";

import Image from "next/image";
import type { RefObject } from "react";
import { PatternPlaceholder } from "@/components/ui/PatternPlaceholder";
import type { ArtifactView } from "./types";

/** Card visual width: 1 column on phones, ~2 at tablet, 3 × ~390px from 1180px. */
const SIZES = "(min-width: 1180px) 400px, (min-width: 768px) 50vw, 100vw";

/**
 * The screenshot area of an artifact card. With screenshots: cover image, and on hover the
 * second image (or the muted loop) slides in. Without: a generated SVG pattern + monogram
 * (TODO(rayen) in projects.ts), whose pattern pans on hover. Hover effects are CSS transforms
 * on `group-lit/card` (hover, or keyboard focus on the card link), so they cost nothing until used and vanish with motion off.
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
            className="object-cover object-top transition-transform duration-500 ease-out group-lit/card:-translate-y-2"
          />
          {hover && !artifact.loop && (
            <Image
              src={hover.src}
              alt=""
              fill
              sizes={SIZES}
              className="translate-y-4 object-cover object-top opacity-0 transition duration-500 ease-out group-lit/card:translate-y-0 group-lit/card:opacity-100"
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
              className="absolute inset-0 size-full object-cover object-top opacity-0 transition-opacity duration-500 group-lit/card:opacity-100"
            />
          )}
        </>
      ) : (
        <PatternPlaceholder
          monogram={artifact.monogram}
          variant={artifact.pattern}
          svgClassName="transition-transform duration-700 ease-out group-lit/card:-translate-x-4 group-lit/card:-translate-y-4"
          monogramClassName="transition-transform duration-500 ease-out group-lit/card:scale-[1.04]"
        />
      )}
    </div>
  );
}
