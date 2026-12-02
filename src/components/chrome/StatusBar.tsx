"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMotionToggle } from "@/components/motion/MotionProvider";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { STAGES } from "@/lib/stages";
import { useTheme } from "@/lib/useTheme";
import { useActiveStage } from "./ActiveStageProvider";
import { CursorPosition } from "./CursorPosition";
import { PaletteButton } from "./palette/PaletteButton";
import { SousseClock } from "./SousseClock";

const item = "inline-flex h-full items-center px-1.5 transition-colors hocus:text-fg";

/**
 * IDE-style status bar, fixed at the bottom (mockup order):
 * stage · Ln/Col · UTF-8 · Sousse time · ── · open to opportunities · >_ palette · EN/FR · theme · motion.
 * Items drop off from the middle as the screen narrows; the toggles always stay.
 */
export function StatusBar({ timeZone }: { timeZone: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const active = useActiveStage();
  const stage = STAGES.find((s) => s.id === active) ?? STAGES[0];
  const { theme, toggle: toggleTheme } = useTheme();
  const motion = useMotionToggle();

  const themeName = t(`status.theme.${theme}`);

  return (
    <aside
      aria-label={t("a11y.statusBar")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] font-mono text-micro text-muted print:hidden"
    >
      <div className="flex h-9 items-center gap-2 px-3 whitespace-nowrap sm:gap-4 sm:px-5">
        <span className="rounded-[3px] bg-signal px-2 py-0.5 text-on-signal uppercase">
          {stage.index} {t(`stages.${stage.id}`)}
        </span>
        <CursorPosition className="hidden tabular-nums sm:inline" />
        <span className="hidden md:inline">{t("status.encoding")}</span>
        <SousseClock timeZone={timeZone} className="hidden min-[400px]:inline" />

        <span className="flex-1" />

        <span className="text-str">
          <span aria-hidden="true">●</span>
          <span className="sr-only md:not-sr-only md:ml-1.5">{t("status.open")}</span>
        </span>

        <PaletteButton variant="status" />

        <div role="group" aria-label={t("status.language")} className="flex h-full items-center">
          {routing.locales.map((l, i) => (
            <span key={l} className="flex h-full items-center">
              {i > 0 && (
                <span aria-hidden="true" className="text-muted">
                  /
                </span>
              )}
              <Link
                href={pathname}
                locale={l}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? "true" : undefined}
                className={cn(item, "uppercase", l === locale ? "text-fg" : "text-muted")}
              >
                {l}
              </Link>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t("status.theme.label", { theme: themeName })}
          className={item}
        >
          <span aria-hidden="true">◐&nbsp;</span>
          {/* Both names are rendered and CSS picks one from <html data-theme>, so the label is
              right on first paint instead of flipping after hydration. */}
          <span className="in-data-[theme=paper]:hidden">{t("status.theme.ink")}</span>
          <span className="hidden in-data-[theme=paper]:inline">{t("status.theme.paper")}</span>
        </button>

        <button
          type="button"
          onClick={motion.toggle}
          aria-pressed={motion.enabled}
          className={item}
        >
          <span className="in-data-[motion=off]:hidden">
            {t("status.motion.value", { state: t("status.motion.on") })}
          </span>
          <span className="hidden in-data-[motion=off]:inline">
            {t("status.motion.value", { state: t("status.motion.off") })}
          </span>
        </button>
      </div>
    </aside>
  );
}
