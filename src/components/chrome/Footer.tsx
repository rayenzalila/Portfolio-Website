import { useTranslations } from "next-intl";
import { StageLink } from "./StageLink";

/** `exit 0` footer, as in the mockup. */
export function Footer() {
  const t = useTranslations("footer");
  return (
    <footer className="mx-auto flex max-w-[1320px] flex-wrap justify-between gap-3 border-t border-line px-4 pt-7 pb-12 font-mono text-xs text-muted md:px-10">
      <span>
        <span className="text-str">{t("exit")}</span>
        <span aria-hidden="true">&nbsp;·&nbsp;</span>
        {t("copyright")}
      </span>
      <span>{t("built")}</span>
      <StageLink stage="source" className="underline-offset-4 hover:text-fg hover:underline">
        {t("back")}
      </StageLink>
    </footer>
  );
}
