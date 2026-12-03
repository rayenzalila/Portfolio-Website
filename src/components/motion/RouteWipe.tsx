"use client";

import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { useMotionEnabled } from "./MotionProvider";

const EASE = [0.76, 0, 0.24, 1] as const;
const HOLD = 0.32; // s the "recompiling…" panel stays before it wipes away

/** Home and project pages are the two ends of the transition. */
const isCompiled = (path: string) => path === "/" || path.startsWith("/work/");

/** What the panel says it's compiling: the home source file or the artifact path. */
const targetOf = (path: string) => (path === "/" ? "rayen.zl" : path.slice(1));

type Run = { id: number; target: string };

/**
 * A short "recompiling…" wipe between the home page and a project page (client navigations
 * only). The new page is already rendered underneath: the panel appears in the same commit
 * (state is derived during render, so there's no flash), a build bar fills, then the panel
 * slides up off the screen. transform/opacity only; never rendered with motion off; doesn't
 * catch clicks (pointer-events: none) and is hidden from assistive tech.
 */
export function RouteWipe() {
  const t = useTranslations("work");
  const enabled = useMotionEnabled();
  const pathname = usePathname(); // locale-less: a language switch is not a page change
  const [prevPath, setPrevPath] = useState(pathname);
  const [run, setRun] = useState<Run | null>(null);

  if (prevPath !== pathname) {
    setPrevPath(pathname);
    if (enabled && isCompiled(prevPath) && isCompiled(pathname)) {
      setRun({ id: (run?.id ?? 0) + 1, target: targetOf(pathname) });
    }
  }

  return (
    <AnimatePresence>
      {enabled && run && (
        <m.div
          key={run.id}
          aria-hidden="true"
          initial={{ y: "0%" }}
          animate={{ y: "-100%" }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, delay: HOLD, ease: EASE }}
          onAnimationComplete={() => setRun(null)}
          className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center border-b border-signal bg-surface"
        >
          <div className="w-[min(420px,calc(100vw-48px))] font-mono text-label">
            <p className="flex justify-between gap-4 text-muted">
              <span>
                <span className="text-signal-fg">$</span> {t("wipe")}
                <span className="rz-caret">…</span>
              </span>
              <span className="truncate text-cm">{t("wipeTarget", { target: run.target })}</span>
            </p>
            <div className="mt-3 h-px bg-line">
              <m.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: HOLD, ease: "easeOut" }}
                className="h-full origin-left bg-signal"
              />
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
