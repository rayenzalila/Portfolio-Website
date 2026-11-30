/** Joins class names, skipping falsy values. Tiny on purpose: no clsx/tailwind-merge needed yet. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
