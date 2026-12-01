import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Generated stand-in for a missing screenshot: one of four SVG patterns (mockup: diagonal
 * stripes, dot grid, rules, graph paper) + the project's monogram. Decorative (aria-hidden).
 * Used by the 03 · compile cards and the /work/[slug] gallery. TODO(rayen) in projects.ts.
 */
export function PatternPlaceholder({
  monogram,
  variant,
  className,
  svgClassName,
  monogramClassName,
}: {
  monogram: string;
  /** 0–3, stable per project. */
  variant: number;
  className?: string;
  svgClassName?: string;
  monogramClassName?: string;
}) {
  const id = useId().replace(/:/g, "");

  const pattern = [
    <pattern
      key="0"
      id={id}
      width="24"
      height="24"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="12" height="24" fill="var(--surface-2)" />
    </pattern>,
    <pattern key="1" id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="var(--line)" />
    </pattern>,
    <pattern key="2" id={id} width="18" height="18" patternUnits="userSpaceOnUse">
      <rect width="18" height="1" fill="var(--surface-2)" />
    </pattern>,
    <pattern key="3" id={id} width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" fill="none" stroke="var(--surface-2)" strokeWidth="2" />
    </pattern>,
  ][((variant % 4) + 4) % 4];

  return (
    <div aria-hidden="true" className={cn("absolute inset-0 overflow-hidden", className)}>
      {/* Oversized so it can pan (card hover) without showing an edge. */}
      <svg className={cn("absolute -inset-6 size-[calc(100%+3rem)]", svgClassName)}>
        <defs>{pattern}</defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      <span
        className={cn(
          "absolute inset-0 grid place-items-center font-display text-[72px] leading-none font-semibold tracking-[-0.02em] text-line select-none",
          monogramClassName,
        )}
      >
        {monogram}
      </span>
    </div>
  );
}
