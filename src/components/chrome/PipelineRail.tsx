"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { STAGES } from "@/lib/stages";
import { useActiveStage } from "./ActiveStageProvider";
import { StageLink } from "./StageLink";

/**
 * Main navigation: 00 source ── 01 lex ── ... ── 05 run.
 * Desktop (≥1280px) shows every label; below that only the active stage keeps its label,
 * the others collapse to their number so the rail fits a 360px screen.
 */
export function PipelineRail({ className }: { className?: string }) {
  const t = useTranslations();
  const active = useActiveStage();

  return (
    <nav aria-label={t("a11y.stagesNav")} className={className}>
      <ol className="flex items-center font-mono text-xs">
        {STAGES.map((stage, i) => {
          const isActive = stage.id === active;
          const label = t(`stages.${stage.id}`);
          return (
            <li key={stage.id} className={cn("flex items-center", i > 0 && "flex-1 lg:flex-none")}>
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className="mx-0.5 h-px min-w-1.5 flex-1 bg-line sm:mx-1 lg:w-5"
                />
              )}
              <StageLink
                stage={stage.id}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-1.5 py-1.5 whitespace-nowrap transition-colors duration-200 sm:px-2.5",
                  isActive
                    ? "border-signal text-signal-fg"
                    : "border-transparent text-muted hocus:text-fg",
                )}
              >
                {isActive && <span aria-hidden="true">●</span>}
                <span>{stage.index}</span>
                <span className={cn(!isActive && "sr-only xl:not-sr-only")}>{label}</span>
              </StageLink>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
