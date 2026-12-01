"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { visibleById } from "@/lib/dom";
import { useActiveStage } from "./ActiveStageProvider";

const LINE_HEIGHT = 24; // px — one "line" of the page = 3 × the 8px baseline
const COLUMNS = 80; // a classic 80-column editor line

/**
 * "Ln x, Col y" as if the page were a file:
 * - Ln = which 24px line of the page is at the top of the viewport.
 * - Col = how far you are through the current section, mapped onto 1–80.
 * Updated at most once per animation frame while scrolling.
 */
export function CursorPosition({ className }: { className?: string }) {
  const t = useTranslations("status");
  const active = useActiveStage();
  const activeRef = useRef(active);
  const [pos, setPos] = useState({ line: 1, col: 1 });

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = Math.floor(window.scrollY / LINE_HEIGHT) + 1;
      const section = visibleById(activeRef.current);
      // No such section on this page (a project page): progress through the whole page.
      const rect = (section ?? document.documentElement).getBoundingClientRect();
      const span = section ? rect.height : rect.height - window.innerHeight;
      const progress = Math.min(Math.max(-rect.top / Math.max(span, 1), 0), 1);
      const col = 1 + Math.round(progress * (COLUMNS - 1));
      setPos((prev) => (prev.line === line && prev.col === col ? prev : { line, col }));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return <span className={className}>{t("position", pos)}</span>;
}
