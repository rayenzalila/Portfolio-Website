import { useTranslations } from "next-intl";
import { PaletteButton } from "./palette/PaletteButton";
import { PipelineRail } from "./PipelineRail";
import { StageLink } from "./StageLink";

/**
 * Sticky top bar (mockup order): <rz/> mark · stage rail · ⌘K (command palette) · ./hire --rayen.
 * Below 1024px the rail drops to its own full-width row.
 */
export function TopBar() {
  const t = useTranslations();

  return (
    <header
      data-topbar
      className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-[6px] print:hidden"
    >
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3 md:px-10 lg:py-3.5">
        <StageLink stage="source" className="font-mono text-base font-medium no-underline">
          {/* A logotype: the glyphs are hidden and the link is named in words. */}
          <span aria-hidden="true">
            <span className="text-muted">&lt;</span>rz<span className="text-signal-fg">/</span>
            <span className="text-muted">&gt;</span>
          </span>
          <span className="sr-only">{t("a11y.home")}</span>
        </StageLink>

        <PipelineRail className="order-last w-full lg:order-none lg:w-auto" />

        <div className="flex items-center gap-2.5">
          <PaletteButton variant="top" className="hidden sm:inline-flex" />
          {/* No magnetic lean here: a sticky header button that drifts toward the pointer reads as
              jitter. The lean stays on the page CTAs (hero, contact, project, 404). */}
          <StageLink
            stage="run"
            className="rounded-lg bg-signal px-3.5 py-2.5 font-mono text-xs font-medium text-on-signal transition-[opacity,scale] duration-150 active:scale-[0.97] hocus:opacity-90"
          >
            {t("nav.hire")}
          </StageLink>
        </div>
      </div>
    </header>
  );
}
