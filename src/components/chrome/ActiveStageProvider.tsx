"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import { visibleById } from "@/lib/dom";
import { STAGES, type StageId } from "@/lib/stages";

const ActiveStageContext = createContext<StageId>("source");

/**
 * Tracks which compiler stage (section) is on screen with one IntersectionObserver.
 * The observer's root margin shrinks the viewport to a thin band in its vertical middle:
 * whichever section crosses that band is the active stage. No scroll listener needed.
 * Project pages (/work/…) are build artifacts, so they sit in 03 · compile. The observer is
 * rebuilt on every page change: coming back home means new section elements.
 */
export function ActiveStageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const onWork = pathname.startsWith("/work/");
  const [active, setActive] = useState<StageId>("source");

  useEffect(() => {
    if (onWork) return;
    const sections = STAGES.map((s) => visibleById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as StageId);
        }
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    sections.forEach((el) => observer.observe(el));

    // The last section may be too short to reach the middle band: activate it at the very bottom.
    const onScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) setActive(sections[sections.length - 1].id as StageId);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [onWork]);

  return (
    <ActiveStageContext.Provider value={onWork ? "compile" : active}>
      {" "}
      {children}
    </ActiveStageContext.Provider>
  );
}

export function useActiveStage() {
  return useContext(ActiveStageContext);
}
