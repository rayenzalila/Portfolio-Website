/**
 * Theme + motion preferences.
 *
 * The source of truth is two attributes on <html>: `data-theme` ("ink" | "paper") and
 * `data-motion` ("on" | "off"). The inline script in the root layout sets them before the first
 * paint (so there's no flash), React reads them with `useSyncExternalStore`, and toggles write
 * them back + persist to localStorage.
 */
export type Theme = "ink" | "paper";
export type MotionPref = "on" | "off";

export const THEME_KEY = "rz-theme";
export const MOTION_KEY = "rz-motion";

export const isTheme = (v: unknown): v is Theme => v === "ink" || v === "paper";
export const isMotionPref = (v: unknown): v is MotionPref => v === "on" || v === "off";

/** Runs in <head> before the body is parsed. Keep it tiny and dependency-free.
 *  It also turns off the browser's scroll restoration: a refresh must never land mid-way
 *  through the hero's scroll sequence (it starts at the top, or at the #section in the URL). */
export const prefsInitScript = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem("${THEME_KEY}"),m=s.getItem("${MOTION_KEY}");if(t!=="ink"&&t!=="paper"){t=matchMedia("(prefers-color-scheme: light)").matches?"paper":"ink"}if(m!=="on"&&m!=="off"){m=matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on"}d.dataset.theme=t;d.dataset.motion=m;d.style.colorScheme=t==="paper"?"light":"dark";history.scrollRestoration="manual"}catch(e){}})();`;

export function subscribeToRootAttributes(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-motion"],
  });
  return () => observer.disconnect();
}

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the choice just won't persist.
  }
}

/** Per-tab storage (the palette's command history): gone when the tab closes. */
export function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Blocked storage: history just won't survive a reload.
  }
}
