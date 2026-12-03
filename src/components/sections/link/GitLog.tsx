"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, type SyntheticEvent } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { useArmed } from "@/components/motion/useArmed";
import { cn } from "@/lib/cn";
import type { CommitView, LaneColor } from "./types";

gsap.registerPlugin(ScrollTrigger);

/** Lane geometry (px): 12px slots, 14px apart, like the mockup's graph column. */
const LANE = 12;
const GAP = 14;
/** Dot centre from the top of a row: 20px row padding + half a 20px text line. */
const DOT_Y = 30;

/* Literal class names per lane colour, so Tailwind sees them. */
const BG: Record<LaneColor, string> = {
  str: "bg-str",
  fn: "bg-fn",
  kw: "bg-kw",
  num: "bg-num",
};
const BORDER: Record<LaneColor, string> = {
  str: "border-str",
  fn: "border-fn",
  kw: "border-kw",
  num: "border-num",
};
const TEXT: Record<LaneColor, string> = {
  str: "text-str",
  fn: "text-fn",
  kw: "text-kw",
  num: "text-num",
};

/**
 * The commit list. ≥768px: a git graph column (lanes per branch, same weight) beside each
 * row. Below: one column, each row's branch shown as a coloured left border.
 * - Each row is a native <details>: click / Enter / Space expands the full diff and the
 *   `git show` header, and it works without JS.
 * - Draw-down, once per page load (motion on, no #hash): the branch lines grow downward as
 *   you scroll, never backwards, and each commit appears when its line reaches it.
 *   Focusing a row before that jumps the sequence to the end.
 */
export function GitLog({ commits, colors }: { commits: CommitView[]; colors: LaneColor[] }) {
  const t = useTranslations("link");
  const enabled = useMotionEnabled();
  const rootRef = useRef<HTMLOListElement>(null);
  const armed = useArmed(rootRef);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const playedRef = useRef(false);
  const graphW = colors.length * LANE + (colors.length - 1) * GAP;
  const opLabel = { "+": t("diff.added"), "~": t("diff.changed") };

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !armed || !root || playedRef.current || window.location.hash.length > 1) return;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const rows = q<HTMLElement>("[data-commit]");

      gsap.set(q("[data-seg]"), { scaleY: 0 });
      gsap.set(q("[data-rail]"), { scaleY: 0 });
      gsap.set(q("[data-fork]"), { scaleX: 0 });
      gsap.set(q("[data-dot]"), { scale: 0, opacity: 0 });
      gsap.set(q("[data-content]"), { opacity: 0, y: 8 });

      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "none" },
        onComplete: () => {
          playedRef.current = true;
          gsap.set(q("[data-seg], [data-rail], [data-fork], [data-dot], [data-content]"), {
            clearProps: "transform,opacity",
          });
        },
      });

      // One time unit per row: the top half of every lane draws, the commit lands at the
      // dot, then the bottom half carries the lines on to the next row.
      rows.forEach((row, r) => {
        const sel = gsap.utils.selector(row);
        tl.to(sel("[data-seg='top']"), { scaleY: 1, duration: 0.5 }, r)
          .to(sel("[data-rail]"), { scaleY: 1, duration: 1 }, r)
          .to(
            sel("[data-dot]"),
            { scale: 1, opacity: 1, duration: 0.25, ease: "back.out(2)" },
            r + 0.45,
          )
          .to(
            sel("[data-content]"),
            { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" },
            r + 0.45,
          )
          .to(sel("[data-fork]"), { scaleX: 1, duration: 0.4, ease: "power2.inOut" }, r + 0.5)
          .to(sel("[data-seg='bottom']"), { scaleY: 1, duration: 0.5 }, r + 0.5);
      });
      tlRef.current = tl;

      // Scroll drives the draw, forward only: progress never goes back, and the trigger is
      // dropped once the log is complete. A short tween smooths the scroll steps.
      let reached = 0;
      const st = ScrollTrigger.create({
        trigger: root,
        start: "top 72%",
        end: "bottom 78%",
        onUpdate: (self) => {
          if (self.progress <= reached) return;
          reached = self.progress;
          gsap.to(tl, { progress: reached, duration: 0.5, ease: "power1.out", overwrite: true });
          if (reached >= 1) st.kill();
        },
      });
      // Landing below the section (reload mid-page): draw it all straight away.
      if (st.progress > 0) st.vars.onUpdate?.(st);
    }, root);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, [enabled, armed]);

  /** A row got focus before the sequence finished: show everything now. */
  const finish = () => {
    const tl = tlRef.current;
    if (tl && !playedRef.current) {
      gsap.killTweensOf(tl);
      tl.progress(1);
    }
  };

  const onToggle = (e: SyntheticEvent<HTMLDetailsElement>) => {
    const el = e.currentTarget;
    if (!enabled || !el.open) return;
    gsap.fromTo(
      el.querySelectorAll("[data-expand]"),
      { opacity: 0, y: -4 },
      { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: 0.04, clearProps: "all" },
    );
  };

  return (
    <ol ref={rootRef} onFocusCapture={finish} className="font-mono text-sm">
      {commits.map((c, i) => {
        const last = i === commits.length - 1;
        const [subject, ...rest] = c.diff;
        return (
          <li
            key={c.id}
            data-commit
            className={cn(
              "relative grid transition-colors duration-200 has-[details[open]]:bg-surface md:grid-cols-[90px_minmax(0,1fr)] md:gap-x-5 lit:bg-surface/60",
              !last && "border-b border-surface-2",
            )}
          >
            {/* < md: the branch as a coloured left border */}
            <span
              aria-hidden="true"
              data-rail
              className={cn("absolute inset-y-0 left-0 w-[3px] origin-top md:hidden", BG[c.color])}
            />

            {/* ≥ md: graph column */}
            <div
              aria-hidden="true"
              className="relative hidden justify-self-center md:block"
              style={{ width: graphW }}
            >
              {c.graph.fork !== null && (
                <span
                  data-fork
                  className={cn("absolute h-0.5 origin-left", BG[colors[0]!])}
                  style={{ top: DOT_Y - 1, left: LANE / 2, width: c.graph.fork * (LANE + GAP) }}
                />
              )}
              {c.graph.lanes.map((lane, l) => {
                const x = l * (LANE + GAP);
                const color = colors[l]!;
                return (
                  <span key={l} className="absolute inset-y-0" style={{ left: x, width: LANE }}>
                    {lane.top && (
                      <span
                        data-seg="top"
                        className={cn("absolute left-[5px] w-0.5 origin-top", BG[color])}
                        style={{ top: 0, height: DOT_Y }}
                      />
                    )}
                    {lane.bottom && (
                      <span
                        data-seg="bottom"
                        className={cn("absolute -bottom-px left-[5px] w-0.5 origin-top", BG[color])}
                        style={{ top: DOT_Y }}
                      />
                    )}
                    {lane.dot && (
                      <span
                        data-dot
                        className={cn(
                          "absolute left-0 size-3 rounded-full",
                          lane.dot === "commit" ? BG[color] : cn("border-2 bg-bg", BORDER[color]),
                        )}
                        style={{ top: DOT_Y - LANE / 2 }}
                      />
                    )}
                  </span>
                );
              })}
            </div>

            <details onToggle={onToggle} className="group/commit min-w-0">
              <summary
                data-content
                className="grid cursor-pointer list-none gap-x-5 gap-y-1.5 py-5 pr-4 pl-5 outline-offset-[-2px] group-open/commit:pb-0 md:grid-cols-[150px_minmax(0,1fr)] md:pl-0 [&::-webkit-details-marker]:hidden"
              >
                <span className="flex flex-wrap items-baseline gap-x-3 md:block">
                  <span className="text-num">{c.hash}</span>
                  <span className="text-xs whitespace-nowrap text-cm md:mt-0.5 md:block">
                    {c.range}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="text-fg">{c.role}</span>{" "}
                  <span className="text-muted">@ {c.org}</span>
                  {c.scope && <span className="text-cm"> · {c.scope}</span>}
                  <span className="sr-only">{`, ${t("onBranch", { branch: c.branch })}`}</span>
                  {c.badges.map((b) => (
                    <span
                      key={b.label}
                      className={cn(
                        "ml-2 inline-block rounded border px-1.5 py-0.5 align-[1px] text-micro leading-none whitespace-nowrap",
                        b.kind === "tag"
                          ? "border-signal text-signal-fg"
                          : b.kind === "head"
                            ? "border-line text-str"
                            : "border-line text-muted",
                      )}
                    >
                      {b.label}
                    </span>
                  ))}
                  {subject && (
                    <DiffLine
                      op={subject.op}
                      label={opLabel[subject.op]}
                      text={subject.text}
                      className="mt-2"
                    />
                  )}
                  {rest.length > 0 && (
                    <span className="mt-1 block text-xs text-cm group-open/commit:hidden">
                      {t("more", { count: rest.length })}
                    </span>
                  )}
                </span>
              </summary>

              <div className="pr-4 pb-5 pl-5 md:pl-[170px]">
                {rest.map((d, k) => (
                  <DiffLine key={k} op={d.op} label={opLabel[d.op]} text={d.text} data-expand />
                ))}
                <dl
                  data-expand
                  className={cn(
                    "mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 border-l-2 pl-3 text-xs",
                    BORDER[c.color],
                  )}
                >
                  <dt className="text-cm">commit</dt>
                  <dd className="truncate text-num" title={c.fullHash}>
                    {c.fullHash}
                  </dd>
                  <dt className="text-cm">{t("meta.branch")}</dt>
                  <dd className={TEXT[c.color]}>{c.branch}</dd>
                  <dt className="text-cm">{t("meta.date")}</dt>
                  <dd className="text-fg-2">{c.range}</dd>
                  <dt className="text-cm">{t("meta.type")}</dt>
                  <dd className="text-fg-2">{c.typeLine}</dd>
                </dl>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

function DiffLine({
  op,
  label,
  text,
  className,
  ...rest
}: {
  op: "+" | "~";
  /** Screen-reader name of the op ("added", "changed"). */
  label: string;
  text: string;
  className?: string;
  "data-expand"?: boolean;
}) {
  return (
    <span
      {...rest}
      className={cn(
        "grid grid-cols-[1.25em_minmax(0,1fr)] text-[13px] leading-[1.8]",
        op === "+" ? "text-str" : "text-num",
        className,
      )}
    >
      <span aria-hidden="true">{op}</span>
      <span>
        <span className="sr-only">{`${label}: `}</span>
        {text}
      </span>
    </span>
  );
}
