import { useTranslations } from "next-intl";
import type { StageId } from "@/lib/stages";

/** "✓ source loaded ──────── next: lex" — the line between two stages (decorative). */
export function StageDivider({ from, to }: { from: StageId; to: StageId }) {
  const t = useTranslations();
  return (
    <div
      aria-hidden="true"
      className="flex items-center gap-4 font-mono text-xs text-cm select-none"
    >
      <span>
        <span className="text-str">✓</span> {t("divider.loaded", { stage: t(`stages.${from}`) })}
      </span>
      <span className="h-px flex-1 bg-line" />
      <span>{t("divider.next", { stage: t(`stages.${to}`) })}</span>
    </div>
  );
}
