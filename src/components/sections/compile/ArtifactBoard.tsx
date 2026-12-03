"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as m from "motion/react-m";
import { AnimatePresence, LayoutGroup, MotionConfig } from "motion/react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { useArmed } from "@/components/motion/useArmed";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { projectHref } from "../parse/types";
import { ArtifactCard } from "./ArtifactCard";
import type { ArtifactView, Filter } from "./types";

gsap.registerPlugin(ScrollTrigger);

const FILTERS: Filter[] = ["all", "web", "mobile", "data"];
const TABLE_TAGS = 2;

/** Layout transition for cards, rows and the active chip. */
const LAYOUT = { type: "spring", stiffness: 420, damping: 38, mass: 0.8 } as const;
const ENTER = { opacity: 0, scale: 0.97 };
const SHOWN = { opacity: 1, scale: 1 };

/**
 * Filter chips + featured cards + "other artifacts" table.
 * - Filtering: Motion layout animations (cards and rows glide to their new slots, the chip
 *   pill slides). With motion off, MotionConfig makes every change instant.
 * - Build sequence, once per page load (motion on, no #hash): cards rise in turn while a
 *   build line runs across each header and its status lands, then the table rows follow.
 *   GSAP animates the inner <article>/<a>, Motion the outer <li>, so they never fight over
 *   the same transform.
 */
export function ArtifactBoard({ artifacts, title }: { artifacts: ArtifactView[]; title: string }) {
  const t = useTranslations("compile");
  const enabled = useMotionEnabled();
  const [filter, setFilter] = useState<Filter>("all");
  const rootRef = useRef<HTMLDivElement>(null);
  const armed = useArmed(rootRef);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const playedRef = useRef(false);

  const matches = (a: ArtifactView) => filter === "all" || a.targets.includes(filter);
  const featured = artifacts.filter((a) => a.featured && matches(a));
  const others = artifacts.filter((a) => !a.featured && matches(a));
  const total = featured.length + others.length;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !armed || !root || playedRef.current || window.location.hash.length > 1) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const cards = q<HTMLElement>("[data-card]");
      const lines = q<HTMLElement>("[data-build-line]");
      const statuses = q<HTMLElement>("[data-card] [data-status]");
      const rows = q<HTMLElement>("[data-artifact-row]");

      gsap.set(cards, { opacity: 0, y: 32 });
      gsap.set(lines, { opacity: 1, scaleX: 0 });
      gsap.set(statuses, { opacity: 0 });
      gsap.set(rows, { opacity: 0, x: -12 });

      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          playedRef.current = true;
          gsap.set([...cards, ...rows], { clearProps: "transform,opacity" });
        },
      });
      const stagger = 0.14;
      tl.to(cards, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger }, 0)
        .to(lines, { scaleX: 1, duration: 0.8, ease: "power2.inOut", stagger }, 0.15)
        .to(statuses, { opacity: 1, duration: 0.2, stagger }, 0.9)
        .to(lines, { opacity: 0, duration: 0.3, stagger }, 1)
        .to(rows, { opacity: 1, x: 0, duration: 0.4, ease: "power2.out", stagger: 0.06 }, 0.7);
      tlRef.current = tl;

      ScrollTrigger.create({
        trigger: root,
        start: "top 75%",
        once: true,
        onEnter: () => tl.play(),
      });
    }, root);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, [enabled, armed]);

  const choose = (next: Filter) => {
    // Filtering before the sequence has run: jump it to the end, the board is now in use.
    const tl = tlRef.current;
    if (tl && !playedRef.current) tl.progress(1);
    setFilter(next);
  };

  const targetName = t(`filters.${filter}`);

  return (
    <MotionConfig reducedMotion={enabled ? "never" : "always"} transition={LAYOUT}>
      <div ref={rootRef}>
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(44px,12vw,56px)] leading-[1.05] font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <LayoutGroup id="compile-filters">
            <div
              role="group"
              aria-label={t("filterLabel")}
              className="flex flex-wrap gap-2 font-mono text-xs"
            >
              {FILTERS.map((f) => {
                const active = f === filter;
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={active}
                    onClick={() => choose(f)}
                    className={cn(
                      "relative rounded-full border px-3.5 py-[9px] leading-4 transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97]",
                      active
                        ? "border-transparent text-bg"
                        : "border-line text-fg-2 hocus:border-muted hocus:text-fg",
                    )}
                  >
                    {active && (
                      <m.span
                        layoutId="compile-filter-pill"
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-fg"
                      />
                    )}
                    <span className="relative">{t(`filters.${f}`)}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        <p aria-live="polite" className="sr-only">
          {t("count", { count: total })}
        </p>

        {featured.length > 0 ? (
          <m.ul
            layout
            className="grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {featured.map((a) => (
                <m.li
                  key={a.slug}
                  layout
                  initial={ENTER}
                  animate={SHOWN}
                  exit={ENTER}
                  className="min-w-0"
                >
                  <ArtifactCard artifact={a} />
                </m.li>
              ))}
            </AnimatePresence>
          </m.ul>
        ) : (
          <p className="rounded-[14px] border border-dashed border-line px-5 py-8 font-mono text-label text-cm">
            {t("emptyFeatured", { target: targetName })}
          </p>
        )}

        <m.div layout="position">
          <p className="mt-12 mb-3 font-mono text-xs text-cm">{t("other")}</p>
          <ul className="border-t border-line font-mono text-sm">
            <AnimatePresence mode="popLayout" initial={false}>
              {others.map((a) => (
                <m.li
                  key={a.slug}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="border-b border-line"
                >
                  <OtherRow artifact={a} />
                </m.li>
              ))}
            </AnimatePresence>
            {others.length === 0 && (
              <li className="border-b border-line py-4 text-cm">
                {t("emptyOther", { target: targetName })}
              </li>
            )}
          </ul>
        </m.div>
      </div>
    </MotionConfig>
  );
}

/** Stack names take their syntax colour when the row is hovered (literal classes for Tailwind). */
const ROW_TOKEN_CLASS = {
  fn: "group-hocus/row:text-fn",
  kw: "group-hocus/row:text-kw",
  str: "group-hocus/row:text-str",
  num: "group-hocus/row:text-num",
  cm: "group-hocus/row:text-cm",
} as const;

/**
 * name · type · stack · year, then an arrow revealed on hover/focus (always shown on touch).
 * Below 768px the row folds to name + arrow, with type · stack · year as a meta line.
 */
function OtherRow({ artifact }: { artifact: ArtifactView }) {
  const shown = artifact.stack.slice(0, TABLE_TAGS);
  const rest = artifact.stack.length - shown.length;
  const more = rest > 0 ? ` +${rest}` : "";

  return (
    <Link
      data-artifact-row
      href={projectHref(artifact.slug)}
      prefetch
      className="group/row grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-4 focus-visible:outline-offset-0 md:grid-cols-[2fr_1fr_2fr_64px_24px]"
    >
      <span className="text-fg transition-colors group-hocus/row:text-signal-fg">
        {artifact.slug}
      </span>

      {/* < md: one meta line under the name */}
      <span className="col-start-1 text-xs text-muted md:hidden">
        {[artifact.typeLabel, shown.map((s) => s.label).join(" · ") + more, artifact.year].join(
          " · ",
        )}
      </span>

      {/* ≥ md: the columns */}
      <span className="hidden text-muted md:inline">{artifact.typeLabel}</span>
      <span className="hidden text-muted md:inline">
        {shown.map((s, i) => (
          <span key={s.id}>
            {i > 0 && " · "}
            <span className={cn("transition-colors", ROW_TOKEN_CLASS[s.token])}>{s.label}</span>
          </span>
        ))}
        {more && <span className="text-cm">{more}</span>}
      </span>
      <span className="hidden text-muted md:inline">{artifact.year}</span>

      <span
        aria-hidden="true"
        className="col-start-2 row-span-2 row-start-1 self-center text-right text-muted transition duration-200 group-hocus/row:text-signal-fg md:col-start-auto md:row-span-1 md:row-start-auto [@media(hover:hover)]:-translate-x-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-visible/row:translate-x-0 [@media(hover:hover)]:group-focus-visible/row:opacity-100 [@media(hover:hover)]:group-hocus/row:translate-x-0 [@media(hover:hover)]:group-hocus/row:opacity-100"
      >
        →
      </span>
    </Link>
  );
}
