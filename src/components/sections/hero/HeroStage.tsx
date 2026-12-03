"use client";

import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { StageLink } from "@/components/chrome/StageLink";
import {
  DESKTOP_QUERY,
  gsap,
  isGsapLoaded,
  loadGsap,
  ScrollTrigger,
  useGsapLoaded,
} from "@/components/motion/gsap";
import { Magnetic } from "@/components/motion/Magnetic";
import { useLenisRef, useMotionEnabled } from "@/components/motion/MotionProvider";
import { layoutBox } from "@/lib/layoutBox";
import { CodeView } from "./CodeView";
import type { HeroSource } from "./source";

const LOG_STEPS = ["lex", "parse", "link"] as const;
const LOG_ROWS = LOG_STEPS.length + 1; // + "✓ compiled in…"
/** Typing is capped so the whole load sequence (typing + build log) stays under 1.8s. */
const TYPE_MS_MAX = 1050;
const LOG_DELAYS_MS = [140, 320, 500, 700];
const SKIP_EVENTS = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
/** Editor scale at the start of the scroll sequence (centred, slightly enlarged). */
const EDITOR_START_SCALE = 1.08;

type Run = { typed: number; log: number };

export function HeroStage({
  source,
  firstName,
  lastName,
  cvMenu,
}: {
  source: HeroSource;
  firstName: string;
  lastName: string;
  cvMenu: ReactNode;
}) {
  const t = useTranslations("hero");
  const enabled = useMotionEnabled();
  const lenisRef = useLenisRef();
  const gsapReady = useGsapLoaded();
  const rootRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<Run | null>(null);
  /* Both sequences play once per page load. These refs survive motion toggles and
     breakpoint changes; only a refresh (a new mount) resets them. */
  const typedOnceRef = useRef(false);
  const lockedRef = useRef(false);

  // Motion off (and the server render) always shows the finished state.
  const live = enabled ? run : null;
  const typed = live?.typed ?? source.length;
  const logShown = live?.log ?? LOG_ROWS;

  /* ── 0. A refresh starts at the top (scroll restoration is off, see prefs.ts), unless the
     URL targets a #section: then the hero skips straight to its finished state. ── */
  useLayoutEffect(() => {
    if (window.location.hash.length > 1) {
      typedOnceRef.current = true;
      lockedRef.current = true;
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  /* ── 1. Load sequence: type rayen.zl, then stream the build log. Any key/click skips it. ── */
  useEffect(() => {
    if (!enabled || typedOnceRef.current) return;
    /* Desktop: the typing starts with the pinned sequence, i.e. once GSAP is in (it's
       fetched before hydration, see motion/gsap). Until then the code stays hidden. */
    if (window.matchMedia(DESKTOP_QUERY).matches && !isGsapLoaded()) {
      let live = true;
      const pending = { stop: () => {} };
      void loadGsap().then(() => {
        if (live) pending.stop = typeSource();
      });
      return () => {
        live = false;
        pending.stop();
      };
    }
    return typeSource();

    function typeSource() {
      const total = source.length;
      const typeMs = Math.min(TYPE_MS_MAX, total * 5);
      const logAt = LOG_DELAYS_MS.map((d) => typeMs + d);
      let raf = 0;
      let t0 = 0;

      const stop = () => {
        cancelAnimationFrame(raf);
        SKIP_EVENTS.forEach((e) => window.removeEventListener(e, finish));
        // Once a frame has actually played, it counts as played (React's dev double-mount
        // cleans up before the first frame, so it still gets its real run).
        if (t0) typedOnceRef.current = true;
      };
      function finish() {
        stop();
        typedOnceRef.current = true;
        setRun(null);
      }
      const tick = (now: number) => {
        t0 ||= now;
        const elapsed = now - t0;
        const log = logAt.filter((at) => elapsed >= at).length;
        if (log === LOG_ROWS) return finish();
        setRun({ typed: Math.round(total * Math.min(1, elapsed / typeMs)), log });
        raf = requestAnimationFrame(tick);
      };

      raf = requestAnimationFrame(tick);
      SKIP_EVENTS.forEach((e) => window.addEventListener(e, finish, { passive: true }));
      return stop;
    }
  }, [enabled, source.length]);

  /* Until the first typing frame is committed, CSS keeps the code hidden (see globals.css,
     [data-hero="ssr"]) so the full code never flashes before being "typed". */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root && (run || !enabled || typedOnceRef.current)) root.dataset.hero = "live";
  }, [run, enabled]);

  /* ── 2. Scroll choreography (desktop) / simple entrance (mobile). ── */
  useLayoutEffect(() => {
    const root = rootRef.current;
    const section = root?.closest("section");
    if (!enabled || !root || !section) return;
    if (!gsapReady) {
      /* Phones and tablets: GSAP isn't loaded with the page, and the hero has no scroll
         sequence there anyway (see the max-width branch below). Resizing up to desktop
         loads it; the hero then shows its finished layout, as it does today. */
      const media = window.matchMedia(DESKTOP_QUERY);
      if (!media.matches) lockedRef.current = true;
      const onChange = () => media.matches && void loadGsap();
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    }

    const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T;
    const editor = q("[data-hero-editor]");
    const reveals = gsap.utils.toArray<HTMLElement>("[data-hero-reveal]", root);
    const words = (["first", "last", "dot"] as const).map((k) => ({
      word: q(`[data-hero-word="${k}"]`),
      token: q(`[data-name="${k}"]`),
    }));

    /** The finished layout (= the mockup): giant name, subtitle + CTAs, editor in its column. */
    const applyFinal = () => {
      gsap.set(editor, { x: 0, scale: 1, opacity: 1 });
      gsap.set(
        words.map((w) => w.token),
        { opacity: 1 },
      );
      gsap.set(
        words.map((w) => w.word),
        { x: 0, y: 0, scale: 1, opacity: 1 },
      );
      gsap.set(reveals, { opacity: 1, y: 0 });
    };

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", (context) => {
      if (lockedRef.current) {
        applyFinal();
        return;
      }

      /* Where each name token sits at progress 0: its layout position inside the editor,
         passed through the editor's start transform (centred + scaled, origin = centre).
         Computed from layout boxes, so it's correct whatever the current scroll/transform. */
      const geometry = () => {
        const e = layoutBox(editor, section);
        const ecx = e.x + e.w / 2;
        const ecy = e.y + e.h / 2;
        const dx = section.clientWidth / 2 - ecx;
        const flights = words.map(({ word, token }) => {
          const tk = layoutBox(token, section);
          const wd = layoutBox(word, section);
          const ratio =
            parseFloat(getComputedStyle(token).fontSize) /
            parseFloat(getComputedStyle(word).fontSize);
          const cx = ecx + EDITOR_START_SCALE * (tk.x + tk.w / 2 - ecx) + dx;
          const cy = ecy + EDITOR_START_SCALE * (tk.y + tk.h / 2 - ecy);
          return {
            x: cx - (wd.x + wd.w / 2),
            y: cy - (wd.y + wd.h / 2),
            scale: EDITOR_START_SCALE * ratio,
          };
        });
        return { dx, flights };
      };

      /* Lock: once the sequence has finished AND the visitor is past the pin, the trigger is
         killed for good. kill(true) unpins and removes the pin spacer (and resets the
         timeline), so we re-apply the final state and shift the scroll up by exactly the
         spacer's height: the content under the viewport doesn't move by a single pixel. */
      let lockQueued = false;
      const lock = () => {
        const st = tl.scrollTrigger;
        if (!st || lockedRef.current) return;
        lockedRef.current = true;
        const pinDistance = st.end - st.start;
        const lenis = lenisRef.current;
        const y = lenis ? lenis.animatedScroll : window.scrollY;
        // A smooth scroll still in flight (wheel inertia, a rail link): keep its destination.
        const target = lenis?.isScrolling === "smooth" ? lenis.targetScroll : null;

        st.kill(true);
        tl.kill();
        context.add(applyFinal);

        if (lenis) {
          lenis.resize();
          lenis.scrollTo(y - pinDistance, { immediate: true, force: true });
          if (target !== null) lenis.scrollTo(target - pinDistance, { force: true });
        } else {
          window.scrollTo(0, y - pinDistance);
        }
        ScrollTrigger.refresh();
      };
      const maybeLock = () => {
        const st = tl.scrollTrigger;
        if (lockQueued || !st || st.progress < 1 || tl.progress() < 1) return;
        lockQueued = true;
        // Next frame: never kill a trigger from inside its own update.
        requestAnimationFrame(lock);
      };

      const header = document.querySelector<HTMLElement>("[data-topbar]");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        // The scrub catches up after the scroll: lock when both have reached the end.
        onComplete: maybeLock,
        scrollTrigger: {
          trigger: section,
          start: () => `top ${header?.offsetHeight ?? 0}px`,
          end: "+=85%",
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onLeave: maybeLock,
        },
      });

      // The editor moves from centre stage to its column.
      tl.fromTo(
        editor,
        { x: () => geometry().dx, scale: EDITOR_START_SCALE, opacity: 1 },
        { x: 0, scale: 1, opacity: 1, ease: "power2.inOut", duration: 1 },
        0,
      );
      // The name tokens detach: a ghost stays in the code...
      tl.fromTo(
        words.map((w) => w.token),
        { opacity: 1 },
        { opacity: 0.15, duration: 0.15 },
        0.02,
      );
      // ...and settle back into the code once the name has landed.
      tl.to(
        words.map((w) => w.token),
        { opacity: 1, duration: 0.2 },
        0.8,
      );
      // ...while the real words fly and scale into the <h1>.
      words.forEach(({ word }, i) => {
        tl.fromTo(
          word,
          {
            x: () => geometry().flights[i].x,
            y: () => geometry().flights[i].y,
            scale: () => geometry().flights[i].scale,
          },
          { x: 0, y: 0, scale: 1, ease: "power3.inOut", duration: 0.8 },
          i * 0.04,
        );
        tl.fromTo(word, { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.02 + i * 0.04);
      });
      tl.fromTo(
        reveals,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, ease: "power2.out", duration: 0.3, stagger: 0.08 },
        0.6,
      );

      // Keyboard users tabbing to a CTA before the sequence ends: jump past it (it then locks).
      const onFocusIn = (event: FocusEvent) => {
        const st = tl.scrollTrigger;
        if (st && st.progress < 1 && reveals.some((r) => r.contains(event.target as Node))) {
          st.scroll(st.end + 1);
        }
      };
      root.addEventListener("focusin", onFocusIn);
      return () => root.removeEventListener("focusin", onFocusIn);
    });

    mm.add("(max-width: 1023.98px)", () => {
      // Phones and tablets: no pin, no flight and no entrance. The name and CTAs are painted
      // with the HTML (they're the LCP element); the editor typing is the only load motion.
      // Coming down from desktop mid-sequence, gsap.matchMedia has already reverted the
      // desktop tweens, so the plain layout is the final state.
      lockedRef.current = true;
    });

    // Clash Display changes the name's size when it loads: re-measure.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => mm.revert();
  }, [enabled, lenisRef, gsapReady]);

  const typing = live !== null;

  return (
    <div
      ref={rootRef}
      data-hero="ssr"
      className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]"
    >
      {/* The name column is a size container: the name is capped at 25cqi so "ZALILA_"
          (about 3.8em wide) fills at most ~95% of it and never reaches the editor. */}
      <div className="[container-type:inline-size] min-w-0">
        <h1 className="relative z-10 font-display text-[min(19vw,112px,22cqi)] leading-[0.86] font-semibold tracking-[-0.03em] whitespace-nowrap uppercase lg:text-[min(10vw,152px,21cqi,24svh)]">
          <span data-hero-word="first" className="inline-block">
            {firstName}
          </span>
          <br />
          <span data-hero-word="last" className="inline-block">
            {lastName}
          </span>
          <span data-hero-word="dot" aria-hidden="true" className="inline-block text-signal">
            _
          </span>
        </h1>

        <p
          data-hero-reveal
          className="mt-8 max-w-[34rem] text-lg leading-normal text-fg-2 sm:text-xl"
        >
          {t("subtitle")}
        </p>

        <div data-hero-reveal className="mt-9 flex flex-wrap gap-3">
          <Magnetic>
            <StageLink
              stage="compile"
              className="inline-flex items-center rounded-[10px] bg-fg px-[22px] py-[15px] text-[15px] font-semibold text-bg transition-[opacity,scale] duration-150 active:scale-[0.97] hocus:opacity-90"
            >
              {t("ctaWork")}
            </StageLink>
          </Magnetic>
          {cvMenu}
        </div>
      </div>

      <figure
        data-hero-editor
        aria-label={t("editor")}
        className="[container-type:inline-size] relative min-w-0 overflow-hidden rounded-[14px] border border-line bg-surface shadow-[var(--editor-shadow)] lg:focus-within:opacity-100! lg:hocus:opacity-100!"
      >
        <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3.5 py-2.5">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-line" />
          <span aria-hidden="true" className="size-2.5 rounded-full bg-line" />
          <span aria-hidden="true" className="size-2.5 rounded-full bg-line" />
          <span className="ml-3 rounded-t-md border border-line border-b-signal bg-surface px-2.5 py-1 font-mono text-xs">
            rayen.zl
          </span>
          {typing && (
            <span aria-hidden="true" className="ml-auto font-mono text-micro text-muted">
              {t("skip")}
            </span>
          )}
        </div>

        <pre
          data-hero-code
          className="overflow-x-auto px-3 py-4 font-mono text-[12px] leading-[1.85] whitespace-pre-wrap sm:px-[18px] sm:py-5 sm:text-[clamp(10px,calc((100cqi-2.75rem)/36.5),14px)] sm:whitespace-pre"
        >
          <CodeView source={source} typed={typed} typing={typing} />
        </pre>

        <div
          data-hero-code
          aria-live="off"
          className="border-t border-line bg-[var(--editor-log)] px-3 py-3.5 font-mono text-[clamp(10px,2.4cqi,12px)] leading-[1.9] text-muted sm:px-[18px]"
        >
          {/* Fade only on reveal: hiding is instant, so the log never flashes before typing. */}
          {LOG_STEPS.map((step, i) => (
            <div
              key={step}
              className={`flex items-baseline gap-2 ${i < logShown ? "opacity-100 transition-opacity duration-150" : "opacity-0"}`}
            >
              <span>{t(`log.${step}`)}</span>
              <span
                aria-hidden="true"
                className="flex-1 translate-y-[-0.3em] border-b border-dotted border-line"
              />
              <span className="text-str">{t("log.ok")}</span>
            </div>
          ))}
          <div
            className={`text-fg ${logShown === LOG_ROWS ? "opacity-100 transition-opacity duration-150" : "opacity-0"}`}
          >
            <span aria-hidden="true" className="text-str">
              ✓
            </span>{" "}
            {t("log.done")}
          </div>
        </div>
      </figure>
    </div>
  );
}
