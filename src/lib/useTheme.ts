"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_KEY, isTheme, subscribeToRootAttributes, writeStored, type Theme } from "./prefs";

const getThemeSnapshot = (): Theme => {
  const t = document.documentElement.dataset.theme;
  return isTheme(t) ? t : "ink";
};
const getServerThemeSnapshot = (): Theme => "ink";

/** Current theme + setter. The inline <head> script already applied it before first paint. */
export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeToRootAttributes,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const setTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    root.dataset.theme = next;
    root.style.colorScheme = next === "paper" ? "light" : "dark";
    writeStored(THEME_KEY, next);
  }, []);

  const toggle = useCallback(
    () => setTheme(getThemeSnapshot() === "ink" ? "paper" : "ink"),
    [setTheme],
  );

  return { theme, setTheme, toggle };
}
