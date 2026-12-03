"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { useArmed } from "./useArmed";

/**
 * GSAP + ScrollTrigger, loaded on demand instead of with the page (~45 KB gz of script that a
 * phone would otherwise download and run before the first paint is "done").
 *
 * - Desktop (≥1024px, motion on): the fetch starts the moment this module runs, before
 *   hydration, because the pinned hero sequence needs it right away.
 * - Phones and tablets: no pinned hero, so it loads when the first animated section is about to
 *   come into view. The first one (Lex) starts ~260px below the fold on a phone, so that
 *   moment is the visitor's first touch, scroll, wheel or key press; failing that, it loads
 *   once the page has been idle for a few seconds (useMobileGsap).
 *
 * `gsap` and `ScrollTrigger` are live bindings: undefined until loaded, then the real modules.
 * Read them only after loadGsap() resolved, i.e. behind useGsapWhenArmed / useGsapLoaded.
 */
export let gsap: typeof import("gsap").gsap;
export let ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;

export const DESKTOP_QUERY = "(min-width: 1024px)";

let promise: Promise<void> | null = null;
let loaded = false;
const listeners = new Set<() => void>();

export function loadGsap(): Promise<void> {
  promise ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, st]) => {
    g.gsap.registerPlugin(st.ScrollTrigger);
    gsap = g.gsap;
    ScrollTrigger = st.ScrollTrigger;
    loaded = true;
    listeners.forEach((fn) => fn());
  });
  return promise;
}

export const isGsapLoaded = () => loaded;

/** Calls `fn` once GSAP is in, without triggering the load. Returns an unsubscribe. */
export function onGsapLoaded(fn: () => void): () => void {
  if (loaded) {
    fn();
    return () => {};
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (
  typeof window !== "undefined" &&
  window.matchMedia(DESKTOP_QUERY).matches &&
  document.documentElement.dataset.motion !== "off"
) {
  void loadGsap();
}

const subscribe = (fn: () => void) => onGsapLoaded(fn);

/** True once GSAP is loaded (by anyone). Doesn't trigger the load. */
export function useGsapLoaded(): boolean {
  return useSyncExternalStore(subscribe, isGsapLoaded, () => false);
}

/**
 * useArmed, plus GSAP: true once the element is within a screen of the viewport AND GSAP is
 * loaded. Sections use it in place of useArmed, so their timelines are built (and their start
 * state shown) only when GSAP can run them. On desktop this also requests GSAP (normally
 * already in flight); on phones the load is left to useMobileGsap.
 */
export function useGsapWhenArmed(ref: RefObject<Element | null>, enabled: boolean): boolean {
  const armed = useArmed(ref);
  const ready = useGsapLoaded();
  useEffect(() => {
    if (enabled && armed && !ready && window.matchMedia(DESKTOP_QUERY).matches) void loadGsap();
  }, [enabled, armed, ready]);
  return armed && ready;
}

const INTENT_EVENTS = ["touchstart", "pointerdown", "wheel", "scroll", "keydown"] as const;
const IDLE_DELAY_MS = 3000;

/**
 * Phones and tablets: loads GSAP on the first sign the visitor is about to scroll (touch,
 * wheel, scroll, key), or after `load` + a few seconds + an idle slot, whichever comes first.
 */
export function useMobileGsap(enabled: boolean) {
  useEffect(() => {
    if (!enabled || loaded || window.matchMedia(DESKTOP_QUERY).matches) return;
    let timer = 0;
    let idle = 0;
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    const cic = window.cancelIdleCallback ?? window.clearTimeout;
    const load = () => {
      cleanup();
      void loadGsap();
    };
    const afterLoad = () => {
      timer = window.setTimeout(() => {
        idle = ric(load, { timeout: 4000 });
      }, IDLE_DELAY_MS);
    };
    function cleanup() {
      INTENT_EVENTS.forEach((e) => window.removeEventListener(e, load));
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(timer);
      if (idle) cic(idle);
    }
    INTENT_EVENTS.forEach((e) => window.addEventListener(e, load, { passive: true, once: true }));
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return cleanup;
  }, [enabled]);
}
