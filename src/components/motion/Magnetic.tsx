"use client";

import * as m from "motion/react-m";
import { useMotionValue, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useMotionEnabled } from "./MotionProvider";

/** How far (px) the CTA leans toward the pointer, at most. Small on purpose. */
const MAX = 5;
const STRENGTH = 0.18;
const SPRING = { stiffness: 260, damping: 20, mass: 0.6 };

/**
 * Wraps a primary CTA so it leans a few pixels toward a mouse pointer and springs back on
 * leave. Mouse only (touch and pen are ignored), nothing at all with motion off. The child keeps
 * its own press state (`active:scale-…`): the lean is on this wrapper, the press on the child,
 * so the two transforms never fight.
 */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const enabled = useMotionEnabled();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  if (!enabled) return <span className={cn("inline-flex", className)}>{children}</span>;

  const onMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width / 2)) * STRENGTH;
    const dy = (event.clientY - (box.top + box.height / 2)) * STRENGTH;
    x.set(Math.max(-MAX, Math.min(MAX, dx)));
    y.set(Math.max(-MAX, Math.min(MAX, dy)));
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <m.span
      style={{ x: sx, y: sy }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={cn("inline-flex", className)}
    >
      {children}
    </m.span>
  );
}
