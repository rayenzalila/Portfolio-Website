"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import type { StageId } from "@/lib/stages";

/**
 * "✓ lex loaded ──────── next: parse" — the line between two stages (decorative).
 * The checkmark draws itself the first time you scroll past it, and stays: a stage that
 * compiled stays compiled. The pending/ticked look is pure CSS keyed on `data-passed` and
 * `data-motion` (globals.css), so without JS or with motion off it renders already ticked.
 */
export function StageDivider({ from, to }: { from: StageId; to: StageId }) {
  const t = useTranslations();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Passed once its top crosses the 3/4 line, or if it's already above it (a #hash link or
    // the rail jumped past it). An IntersectionObserver reports the current state on observe
    // and follows layout changes (the hero's pin spacing) without forcing a layout itself.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
          el.dataset.passed = "";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-divider
      aria-hidden="true"
      className="flex items-center gap-4 font-mono text-xs text-cm select-none"
    >
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span className="relative inline-flex size-3 items-center justify-center text-str">
          <svg viewBox="0 0 12 12" className="size-3" fill="none">
            <path
              d="M2 6.4 4.8 9.2 10 3"
              pathLength={1}
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="rz-tick-path"
            />
          </svg>
          <span className="rz-tick-pending absolute size-1 rounded-full bg-cm" />
        </span>
        {t("divider.loaded", { stage: t(`stages.${from}`) })}
      </span>
      <span className="h-px flex-1 bg-line" />
      <span className="whitespace-nowrap">{t("divider.next", { stage: t(`stages.${to}`) })}</span>
    </div>
  );
}
