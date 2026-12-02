import { useTranslations } from "next-intl";
import { profile } from "@/data/profile";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const LANGS = ["en", "fr"] as const;
const MENU_ID = "cv-menu";

/**
 * "Download CV" → a small EN / FR menu. Built on the native Popover API (`popovertarget`):
 * open/close, Escape, click-outside and focus return all come from the browser, with zero JS.
 * CSS anchor positioning places it under the button; where unsupported it falls back to the
 * browser's centred popover. The visitor's current language is listed first.
 */
export function CvMenu({ locale }: { locale: string }) {
  const t = useTranslations("hero");
  const langs = [...LANGS].sort((a, b) => Number(b === locale) - Number(a === locale));

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        className="rz-cv-anchor inline-flex items-center gap-2.5 rounded-[10px] border border-line px-5 py-3.5 font-mono text-[15px] transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97] hocus:border-muted"
      >
        <span aria-hidden="true">↓</span>
        {t("ctaCv")}
        <span aria-hidden="true" className="text-muted">
          EN / FR
        </span>
      </button>

      <div
        id={MENU_ID}
        popover="auto"
        className="rz-cv-popover w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-1.5 font-mono text-[13px] text-fg shadow-[0_24px_60px_rgb(0_0_0/0.35)]"
      >
        <p className="px-3 pt-2 pb-1.5 text-micro text-cm">{t("cvMenu")}</p>
        <ul>
          {langs.map((lang) => {
            const file = profile.cv[lang];
            const name = file.split("/").pop();
            const current = lang === locale;
            const body = (
              <>
                <span className={cn("w-2", current ? "text-signal-fg" : "text-transparent")}>
                  <span aria-hidden="true">●</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{name}</span>
                  <span className="text-micro text-muted">
                    {t(lang === "en" ? "cvEn" : "cvFr")}
                    {!profile.cv.available && ` · ${t("cvPending")}`}
                  </span>
                </span>
                <span aria-hidden="true" className="text-muted">
                  {profile.cv.available ? "↓" : "—"}
                </span>
              </>
            );
            const row = "flex items-center gap-2.5 rounded-lg px-3 py-2.5";

            return (
              <li key={lang} lang={lang}>
                {profile.cv.available ? (
                  <a
                    href={file}
                    download
                    hrefLang={lang}
                    type="application/pdf"
                    className={cn(row, "transition-colors hocus:bg-surface-2")}
                  >
                    {body}
                  </a>
                ) : (
                  <span aria-disabled="true" className={cn(row, "cursor-not-allowed")}>
                    {body}
                  </span>
                )}
              </li>
            );
          })}
          <li className="mt-1 border-t border-line pt-1">
            <Link
              href="/cv"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors hocus:bg-surface-2"
            >
              <span className="w-2" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">cv.html</span>
                <span className="text-micro text-muted">{t("cvHtml")}</span>
              </span>
              <span aria-hidden="true" className="text-muted">
                →
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </>
  );
}
