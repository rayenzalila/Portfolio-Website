"use client";

import type { MouseEvent } from "react";
import { useScrollTo } from "@/components/motion/MotionProvider";

/**
 * Click handler for in-page `#stage` links. The links are real anchors (they work without JS);
 * with JS we scroll through Lenis, keep the hash in the URL and move keyboard focus to the
 * section so the next Tab continues from there.
 */
export function useStageNavigation() {
  const scrollTo = useScrollTo();

  return (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    scrollTo(target);
    history.replaceState(null, "", `#${id}`);
    target.focus({ preventScroll: true });
  };
}
