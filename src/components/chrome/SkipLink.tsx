"use client";

import { useTranslations } from "next-intl";

/**
 * First focusable element on the page. Hidden until it receives keyboard focus.
 * A plain #main anchor without JS; with JS it focuses the <main> that is actually shown
 * (hidden, previously visited pages stay mounted and carry their own #main).
 */
export function SkipLink() {
  const t = useTranslations("a11y");
  return (
    <a
      href="#main"
      onClick={(event) => {
        const main = Array.from(document.querySelectorAll<HTMLElement>("main")).find(
          (el) => el.getClientRects().length > 0,
        );
        if (!main) return;
        event.preventDefault();
        main.focus();
      }}
      className="fixed top-3 left-3 z-[60] -translate-y-24 rounded-lg bg-signal px-4 py-3 font-mono text-label text-on-signal focus-visible:translate-y-0 print:hidden"
    >
      {t("skipToContent")}
    </a>
  );
}
