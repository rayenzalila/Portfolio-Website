import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Stage } from "@/lib/stages";

const GUTTER = Array.from({ length: 120 }, (_, i) => i + 1).join("\n");

/**
 * Wrapper for one compiler stage: `// 01 — lex` label, editor-style line numbers in the left
 * gutter (≥768px, decorative), and the anchor id the rail and status bar track.
 */
export async function SectionShell({
  stage,
  children,
  className,
  labelSuffix,
  labelClassName,
}: {
  stage: Stage;
  children?: ReactNode;
  className?: string;
  /** Extra comment text after the stage name, e.g. `// 00 — source · software engineer · …`. */
  labelSuffix?: string;
  labelClassName?: string;
}) {
  const t = await getTranslations();
  const labelId = `${stage.id}-label`;

  return (
    <section
      id={stage.id}
      data-stage={stage.id}
      aria-labelledby={labelId}
      tabIndex={-1}
      className={cn("relative py-24 focus-visible:outline-none", className)}
    >
      {/* Decorative, like the baseline grid: the numbers are painted by CSS from data-lines
          (globals.css, .rz-gutter::before), so they're not text in the DOM or the
          accessibility tree, and stay deliberately faint. */}
      <div
        aria-hidden="true"
        data-gutter
        data-lines={GUTTER}
        className="rz-gutter pointer-events-none absolute top-24 bottom-0 -left-10 hidden w-7 overflow-hidden text-right font-mono text-micro leading-6 text-gutter select-none md:block"
      />

      <p
        id={labelId}
        className={cn("mb-3.5 font-mono text-label leading-6 text-cm", labelClassName)}
      >
        {`// ${stage.index} — ${t(`stages.${stage.id}`)}`}
        {labelSuffix && (
          <>
            <span aria-hidden="true">{"  ·  "}</span>
            <span>{labelSuffix}</span>
          </>
        )}
      </p>

      {children ?? (
        <p className="font-mono text-label leading-6 text-muted">{t("sections.pending")}</p>
      )}
    </section>
  );
}
