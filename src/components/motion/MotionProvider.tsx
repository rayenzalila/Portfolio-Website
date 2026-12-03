"use client";

import Lenis from "lenis";
import { LazyMotion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { usePathname } from "@/i18n/navigation";
import { gsap, isGsapLoaded, onGsapLoaded, ScrollTrigger, useMobileGsap } from "./gsap";
import {
  MOTION_KEY,
  isMotionPref,
  readStored,
  subscribeToRootAttributes,
  writeStored,
  type MotionPref,
} from "@/lib/prefs";

/* Motion features (~25 KB gz) load after hydration instead of with the page; see motionFeatures. */
const loadMotionFeatures = () => import("./motionFeatures").then((mod) => mod.default);

type MotionContextValue = {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  /** Read at call time (a ref, not state): the instance only matters when scrolling. */
  lenisRef: RefObject<Lenis | null>;
};

const MotionContext = createContext<MotionContextValue | null>(null);

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const getMotionSnapshot = () => document.documentElement.dataset.motion !== "off";
/* On the server (and during hydration) we assume motion OFF: components render their final,
   fully readable state, and animations only kick in once the client confirms motion is allowed. */
const getServerMotionSnapshot = () => false;

function applyMotion(pref: MotionPref) {
  document.documentElement.dataset.motion = pref;
}

/**
 * Global motion switch.
 * - Default: follows the OS `prefers-reduced-motion` setting (live).
 * - The status-bar toggle stores an explicit choice, which then wins over the OS setting.
 * - When enabled, starts Lenis smooth scrolling driven by GSAP's ticker, so Lenis and
 *   ScrollTrigger share one animation frame loop and never drift apart.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const enabled = useSyncExternalStore(
    subscribeToRootAttributes,
    getMotionSnapshot,
    getServerMotionSnapshot,
  );
  const lenisRef = useRef<Lenis | null>(null);

  // Follow OS changes while the user hasn't made an explicit choice.
  useEffect(() => {
    const media = window.matchMedia(REDUCED_QUERY);
    const onChange = () => {
      if (!isMotionPref(readStored(MOTION_KEY))) applyMotion(media.matches ? "off" : "on");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  /* Phones and tablets don't load GSAP with the page (see ./gsap). */
  useMobileGsap(enabled);

  useEffect(() => {
    if (!enabled) {
      if (isGsapLoaded()) ScrollTrigger.refresh();
      return;
    }

    /* Lenis runs on its own animation frames until GSAP is in, then on GSAP's ticker, so
       Lenis and ScrollTrigger share one frame loop and never drift apart. */
    const instance = new Lenis({ autoRaf: false, anchors: false });
    let raf = 0;
    const loop = (now: number) => {
      instance.raf(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onTick = (time: number) => instance.raf(time * 1000); // gsap time is in seconds
    let attached = false;
    const unsubscribe = onGsapLoaded(() => {
      cancelAnimationFrame(raf);
      instance.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0); // don't let gsap "catch up" after a tab switch: Lenis handles it
      attached = true;
    });
    lenisRef.current = instance;

    return () => {
      unsubscribe();
      cancelAnimationFrame(raf);
      if (attached) gsap.ticker.remove(onTick);
      instance.destroy();
      lenisRef.current = null;
    };
  }, [enabled]);

  /* A new page starts at its very top. Next scrolls the new segment into view, which leaves it
     under the sticky top bar (~60px down), and Lenis keeps its own scroll target, so both are
     reset. A #hash URL (e.g. "back to work" → /#compile) keeps Next's jump to the section.
     Runs as a passive effect, i.e. after Next's own scroll handling. */
  const pathname = usePathname();
  const firstPathRef = useRef(true);
  useEffect(() => {
    if (firstPathRef.current) {
      firstPathRef.current = false;
      return;
    }
    if (window.location.hash.length > 1) return;
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  const setEnabled = useCallback((next: boolean) => {
    const pref: MotionPref = next ? "on" : "off";
    writeStored(MOTION_KEY, pref);
    applyMotion(pref);
  }, []);

  const value = useMemo(() => ({ enabled, setEnabled, lenisRef }), [enabled, setEnabled]);

  return (
    <MotionContext.Provider value={value}>
      {/* strict: a stray `motion.*` (which would pull the full bundle back in) throws in dev. */}
      <LazyMotion features={loadMotionFeatures} strict>
        {children}
      </LazyMotion>
    </MotionContext.Provider>
  );
}

function useMotionContext() {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error("Motion hooks must be used inside <MotionProvider>.");
  return ctx;
}

/** `true` when animations may run. When `false`, render final states instantly. */
export function useMotionEnabled() {
  return useMotionContext().enabled;
}

export function useMotionToggle() {
  const { enabled, setEnabled } = useMotionContext();
  return { enabled, setEnabled, toggle: () => setEnabled(!enabled) };
}

/** The live Lenis instance (null when motion is off). Read `.current` at call time. */
export function useLenisRef() {
  return useMotionContext().lenisRef;
}

/** Scrolls to an element: Lenis when motion is on, an instant jump when it's off. */
export function useScrollTo() {
  const { lenisRef } = useMotionContext();
  return useCallback(
    (target: HTMLElement) => {
      const header = document.querySelector<HTMLElement>("[data-topbar]");
      const offset = -(header?.offsetHeight ?? 0);
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { offset });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top, behavior: "instant" });
      }
    },
    [lenisRef],
  );
}
