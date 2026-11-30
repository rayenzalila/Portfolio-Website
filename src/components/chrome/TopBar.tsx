import { useTranslations } from "next-intl";
import { PipelineRail } from "./PipelineRail";
import { StageLink } from "./StageLink";

/**
 * Sticky top bar (mockup order): <rz/> mark · stage rail · ⌘K · ./hire --rayen.
 * Below 1024px the rail drops to its own full-width row.
 */
export function TopBar() {
  const t = useTranslations();

  return (
    <header
      data-topbar
      className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-[6px]"
    >
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3 md:px-10 lg:py-3.5">
        <StageLink
          stage="source"
          aria-label={t("a11y.home")}
          className="font-mono text-base font-medium no-underline"
        >
          <span className="text-muted">&lt;</span>rz<span className="text-signal-fg">/</span>
          <span className="text-muted">&gt;</span>
        </StageLink>

        <PipelineRail className="order-last w-full lg:order-none lg:w-auto" />

        <div className="flex items-center gap-2.5">
          {/* Wired to the cmdk command palette in a later task. */}
          <button
            type="button"
            disabled
            aria-label={t("nav.paletteLabel")}
            className="hidden cursor-not-allowed items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs text-muted sm:inline-flex"
          >
            <kbd className="font-mono">⌘K</kbd>
            <span>{t("nav.palette")}</span>
          </button>
          <StageLink
            stage="run"
            className="rounded-lg bg-signal px-3.5 py-2.5 font-mono text-xs font-medium text-on-signal transition-opacity hover:opacity-90"
          >
            {t("nav.hire")}
          </StageLink>
        </div>
      </div>
    </header>
  );
}
