"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { useArmed } from "@/components/motion/useArmed";
import { layoutBox } from "@/lib/layoutBox";
import type { ChipType, ProseWord } from "@/lib/lexer/prose";

gsap.registerPlugin(ScrollTrigger);

const TYPE_CLASS: Record<ChipType, string> = {
  IDENT: "text-fn",
  FN: "text-fn",
  KEYWORD: "text-kw",
  STRING: "text-str",
  NUMBER: "text-num",
  COMMENT: "text-cm",
};

/** Seconds for the toggle replay (token ⇄ text). */
const REPLAY_S = 1.2;

type Mode = "tokens" | "text";

function Chip({
  type,
  display,
  className = "",
  ...rest
}: {
  type: ChipType | null;
  display: string;
  className?: string;
} & Record<`data-${string}`, string | boolean | undefined>) {
  return (
    <span
      {...rest}
      className={`relative inline-flex items-baseline gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[12px] leading-none sm:text-[13px] ${className}`}
    >
      <span
        data-chip-frame
        className={`absolute inset-0 rounded-md border ${type ? "border-line bg-surface" : "border-line/70"}`}
      />
      {type && (
        <span data-chip-label className="relative text-[10px] text-cm">
          {type}
        </span>
      )}
      <span data-chip-text className={`relative ${type ? TYPE_CLASS[type] : "text-fg-2"}`}>
        {display}
      </span>
    </span>
  );
}

/**
 * The bio as a stream of lexer tokens that, scrubbed by scroll, slide and snap into the real
 * paragraphs. FLIP: each chip is measured against its word in the (always rendered) prose and
 * moved there with transforms only. Plays once per page load, then stays as text; the toggle
 * replays it either way.
 */
export function LexStage({
  paragraphs,
  legend,
}: {
  paragraphs: ProseWord[][];
  legend: { type: ChipType; display: string }[];
}) {
  const t = useTranslations("lex");
  const enabled = useMotionEnabled();
  const rootRef = useRef<HTMLDivElement>(null);
  const armed = useArmed(rootRef);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const lockedRef = useRef(false);
  const [locked, setLocked] = useState(false);
  const [mode, setMode] = useState<Mode>("text");

  // Before the scroll sequence has played, the bio is shown as tokens.
  const shown: Mode = enabled && armed && !locked ? "tokens" : mode;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !armed || !root) return;
    const bio = root.querySelector<HTMLElement>("[data-bio]")!;
    const stream = root.querySelector<HTMLElement>("[data-stream]")!;
    const prose = root.querySelector<HTMLElement>("[data-prose]")!;
    const chips = gsap.utils.toArray<HTMLElement>("[data-chip]", stream);
    const words = gsap.utils.toArray<HTMLElement>("[data-word]", prose);
    // Each chip's chrome (outline + type label), tagged with its chip's index for the stagger.
    const chromeOf = new Map<Element, number>();
    const frames = chips.flatMap((chip, i) =>
      Array.from(chip.querySelectorAll<HTMLElement>("[data-chip-frame], [data-chip-label]")).map(
        (el) => (chromeOf.set(el, i), el),
      ),
    );
    const legendActive = root.querySelector<HTMLElement>("[data-legend-active]");
    const [assembling, done] = gsap.utils.toArray<HTMLElement>("[data-comment]", root);

    // A #section URL lands on the finished page: no sequence (same rule as the hero).
    if (window.location.hash.length > 1) lockedRef.current = true;

    /* Where each chip must go: its text centre onto its word's centre, scaled to the prose
       font size. Layout boxes ignore transforms, so this is valid at any progress. Cached
       until the next ScrollTrigger refresh (resize, fonts…). */
    let cache: { x: number; y: number; scale: number; origin: string }[] | null = null;
    const geometry = () =>
      (cache ??= chips.map((chip, i) => {
        const text = chip.querySelector<HTMLElement>("[data-chip-text]")!;
        const c = layoutBox(chip, bio);
        const tx = layoutBox(text, bio);
        const w = layoutBox(words[i], bio);
        // Plain words land at exactly their prose width (mono → sans); curated chips
        // ("Sousse" with quotes, owning()) differ in text, so they match the font size.
        const scale =
          text.textContent === words[i].textContent
            ? w.w / tx.w
            : parseFloat(getComputedStyle(words[i]).fontSize) /
              parseFloat(getComputedStyle(text).fontSize);
        const cx = tx.x + tx.w / 2;
        const cy = tx.y + tx.h / 2;
        return {
          x: w.x + w.w / 2 - cx,
          y: w.y + w.h / 2 - cy,
          scale,
          origin: `${cx - c.x}px ${cy - c.y}px`,
        };
      }));
    const resetCache = () => (cache = null);
    ScrollTrigger.addEventListener("refreshInit", resetCache);

    const ctx = gsap.context(() => {
      gsap.set(stream, { autoAlpha: 1 });
      /* Token state up front: staggered tweens only render their from-values once the
         playhead reaches them, so set the starting point explicitly. */
      gsap.set(words, { opacity: 0 });
      gsap.set(frames, { opacity: 1 });
      gsap.set(chips, { opacity: 1 });

      const lock = () => {
        const tl = tlRef.current;
        if (!tl || lockedRef.current) return;
        lockedRef.current = true;
        // Detach from scroll for good, keep the timeline (the toggle replays it).
        tl.scrollTrigger?.kill(false, true);
        tl.progress(1);
        setLocked(true);
        setMode("text");
      };
      let lockQueued = false;
      const maybeLock = () => {
        const tl = tlRef.current;
        const st = tl?.scrollTrigger;
        if (lockQueued || !tl || !st || st.progress < 1 || tl.progress() < 1) return;
        lockQueued = true;
        requestAnimationFrame(lock);
      };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onComplete: maybeLock,
        scrollTrigger: lockedRef.current
          ? undefined
          : {
              trigger: bio,
              start: "top 65%",
              end: "top 15%",
              scrub: 0.6,
              invalidateOnRefresh: true,
              onLeave: maybeLock,
            },
      });

      /* Per token, in a wave from first to last: the chip slides onto its word, sheds its
         chrome, then swaps for the real word as it lands (so mono and sans never overlap). */
      const each = 0.3 / Math.max(1, chips.length);
      tl.fromTo(
        chips,
        { x: 0, y: 0, scale: 1, transformOrigin: (i: number) => geometry()[i].origin },
        {
          x: (i: number) => geometry()[i].x,
          y: (i: number) => geometry()[i].y,
          scale: (i: number) => geometry()[i].scale,
          ease: "power3.inOut",
          duration: 0.6,
          stagger: { each },
        },
        0,
      );
      tl.fromTo(
        frames,
        { opacity: 1 },
        {
          opacity: 0,
          duration: 0.3,
          stagger: (_: number, el: Element) => (chromeOf.get(el) ?? 0) * each,
        },
        0.1,
      );
      tl.fromTo(chips, { opacity: 1 }, { opacity: 0, duration: 0.15, stagger: { each } }, 0.5);
      tl.fromTo(words, { opacity: 0 }, { opacity: 1, duration: 0.15, stagger: { each } }, 0.48);
      if (legendActive) {
        tl.fromTo(legendActive, { y: -6, rotate: -2 }, { y: 0, rotate: 0, duration: 0.3 }, 0.6);
        tl.fromTo(
          legendActive.querySelector("[data-legend-outline]"),
          { opacity: 1 },
          { opacity: 0, duration: 0.3 },
          0.6,
        );
      }
      if (assembling && done) {
        tl.fromTo(assembling, { opacity: 1 }, { opacity: 0, duration: 0.08 }, 0.88);
        tl.fromTo(done, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.92);
      }

      tlRef.current = tl;
      if (lockedRef.current) {
        tl.progress(1);
        requestAnimationFrame(() => setLocked(true));
      }
    }, root);

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", resetCache);
      if (tlRef.current) gsap.killTweensOf(tlRef.current);
      ctx.revert();
      tlRef.current = null;
    };
  }, [enabled, armed]);

  const toggle = () => {
    const next: Mode = shown === "tokens" ? "text" : "tokens";
    const tl = tlRef.current;
    if (enabled && tl) {
      if (!lockedRef.current) {
        lockedRef.current = true;
        tl.scrollTrigger?.kill(false, true);
        setLocked(true);
      }
      gsap.killTweensOf(tl); // stop the scrub catch-up or a replay in flight
      tl.tweenTo(next === "text" ? tl.duration() : 0, {
        duration: REPLAY_S,
        ease: "power2.inOut",
      });
    }
    setMode(next);
  };

  // Flat word index → chip i pairs with word i.
  const offsets = paragraphs.map((_, p) =>
    paragraphs.slice(0, p).reduce((n, words) => n + words.length, 0),
  );

  return (
    <div
      ref={rootRef}
      // Motion off: the toggle swaps instantly via CSS (with motion on, GSAP drives it).
      data-mode={enabled ? undefined : mode}
      className="group/lex min-w-0"
    >
      <div aria-hidden="true" className="mb-7 flex flex-wrap gap-2">
        {legend.map((chip, i) => (
          <span
            key={i}
            className="relative inline-flex items-baseline gap-1.5 rounded-md border border-line px-2.5 py-1.5 font-mono text-[12px] leading-none sm:text-[13px]"
            data-legend-active={i === legend.length - 1 ? true : undefined}
          >
            {/* The chip "being placed" (mockup): signal outline that fades once assembled. */}
            {i === legend.length - 1 && (
              <span
                data-legend-outline
                className="absolute -inset-px rounded-md border border-signal opacity-0"
              />
            )}
            <span className="text-[10px] text-cm">{chip.type}</span>
            <span className={TYPE_CLASS[chip.type]}>{chip.display}</span>
          </span>
        ))}
        <span className="relative inline-grid rounded-md border border-dashed border-line px-2.5 py-1.5 font-mono text-[12px] leading-none sm:text-[13px]">
          <span data-comment className="col-start-1 row-start-1 text-cm opacity-0">
            <span className="text-[10px]">COMMENT</span> {t("assembling")}
          </span>
          <span data-comment className="col-start-1 row-start-1 text-cm">
            <span className="text-[10px]">COMMENT</span> {t("done")}
          </span>
        </span>
      </div>

      <div data-bio className="relative">
        <div
          data-prose
          className="space-y-4 text-[19px] leading-[1.65] text-fg-2 group-data-[mode=tokens]/lex:opacity-0"
        >
          {paragraphs.map((words, p) => (
            <p key={p} className="max-w-[40rem]">
              {words.map((w, i) => (
                <span key={i}>
                  {i > 0 && " "}
                  <span
                    data-word
                    className={`whitespace-nowrap ${w.type === "IDENT" && w.display === "Rayen" ? "text-fg" : ""}`}
                  >
                    {w.text}
                  </span>
                </span>
              ))}
            </p>
          ))}
        </div>

        <div
          data-stream
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-x-0 top-0 flex flex-wrap gap-1.5 group-data-[mode=tokens]/lex:visible"
        >
          {paragraphs.map((words, p) => (
            <span key={p} className="contents">
              {p > 0 && <span className="basis-full" />}
              {words.map((w, i) => (
                <Chip key={offsets[p] + i} data-chip type={w.type} display={w.display} />
              ))}
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        className="mt-6 rounded-lg border border-line px-3 py-2 font-mono text-xs text-muted transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97] hocus:border-muted hocus:text-fg"
      >
        <span aria-hidden="true">↻ </span>
        {shown === "tokens" ? t("viewText") : t("viewTokens")}
      </button>
    </div>
  );
}
