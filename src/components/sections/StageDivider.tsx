"use client";

import { useTranslations } from "next-intl";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
    const pass = () => (el.dataset.passed = "");
    // Already above the 3/4 line (a #hash link or the rail jumped past it)? Checked on every
    // ScrollTrigger refresh too, since the hero's pin spacing can shift the page after mount.
    const check = () => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.75) pass();
    };
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 75%",
      once: true,
      onEnter: pass,
    });
    ScrollTrigger.addEventListener("refresh", check);
    const frame = requestAnimationFrame(check);
    return () => {
      cancelAnimationFrame(frame);
      ScrollTrigger.removeEventListener("refresh", check);
      trigger.kill();
    };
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
