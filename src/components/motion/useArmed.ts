"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once the element comes within about one screen of the viewport, and stays true.
 *
 * Below-the-fold sections set up their scroll animations (GSAP timelines, ScrollTriggers,
 * layout measurements) only when armed, not during hydration. Until then they render their
 * final, readable state; they switch to the animation's start state while still a screen
 * away, so nothing visibly jumps. On a mid-range phone this moved ~1.3s of script and forced
 * layout out of the page load. A #section link arms its target at once (it's in view).
 */
export function useArmed(ref: RefObject<Element | null>, margin = "100% 0px"): boolean {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (armed || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, armed]);
  return armed;
}
