import { getTranslations } from "next-intl/server";

/** First focusable element on the page. Hidden until it receives keyboard focus. */
export async function SkipLink() {
  const t = await getTranslations("a11y");
  return (
    <a
      href="#main"
      className="fixed top-3 left-3 z-[60] -translate-y-24 rounded-lg bg-signal px-4 py-3 font-mono text-label text-on-signal focus-visible:translate-y-0"
    >
      {t("skipToContent")}
    </a>
  );
}
