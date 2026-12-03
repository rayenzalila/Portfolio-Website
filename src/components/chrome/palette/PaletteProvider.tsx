"use client";

import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loadSearch } from "./useSearchIndex";

/* The palette (cmdk + Radix dialog) is only downloaded when it's first needed. */
const importPalette = () => import("./CommandPalette");
const CommandPalette = dynamic(importPalette, { ssr: false });

type PaletteContextValue = {
  open: () => void;
  /** Warm up the code and the index (on hover / focus of a palette button). */
  preload: () => void;
};

const PaletteContext = createContext<PaletteContextValue | null>(null);

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * Global command palette. Opens with ⌘K / Ctrl+K (toggles), "/" (outside text fields) and the
 * buttons in the top bar and status bar.
 */
export function PaletteProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const show = useCallback(() => {
    setMounted(true);
    setOpen(true);
  }, []);

  const preload = useCallback(() => {
    void importPalette();
    void loadSearch(locale).catch(() => {});
  }, [locale]);

  // Fetch the palette's code on the visitor's first interaction (a key, a pointer move, a
  // scroll), so a quick ⌘K + typing loses no keystrokes. Not on idle: on a slow phone that
  // put ~1s of script evaluation inside the page load for something most visitors never open.
  useEffect(() => {
    const events = ["keydown", "pointermove", "pointerdown", "touchstart", "wheel", "scroll"];
    const warm = () => {
      events.forEach((e) => window.removeEventListener(e, warm));
      void importPalette();
    };
    events.forEach((e) => window.addEventListener(e, warm, { passive: true, once: true }));
    return () => events.forEach((e) => window.removeEventListener(e, warm));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMounted(true);
        setOpen((o) => !o);
      } else if (e.key === "/" && !mod && !e.altKey && !isEditable(e.target)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  const value = useMemo(() => ({ open: show, preload }), [show, preload]);

  return (
    <PaletteContext.Provider value={value}>
      {children}
      {mounted && <CommandPalette open={open} onOpenChange={setOpen} />}
    </PaletteContext.Provider>
  );
}

export function usePalette() {
  const ctx = useContext(PaletteContext);
  if (!ctx) throw new Error("usePalette must be used inside <PaletteProvider>.");
  return ctx;
}
