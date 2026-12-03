"use client";

import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const ROW =
  "flex items-center justify-between gap-3 rounded-[10px] border border-line p-4 transition-colors hocus:border-muted";

/**
 * Contact column next to the terminal: copy-email button (with a toast), LinkedIn, GitHub,
 * CV download EN / FR (+ the /cv page) and the availability line.
 */
export function ContactLinks({
  email,
  linkedin,
  github,
  cv,
  className,
}: {
  email: string;
  linkedin: string;
  github: string;
  cv: { en: string; fr: string; available: boolean };
  className?: string;
}) {
  const t = useTranslations("run.links");
  const tStatus = useTranslations("status");
  const enabled = useMotionEnabled();
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let text = t("copied");
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      text = t("copyFailed");
    }
    clearTimeout(timer.current);
    setToast({ id: Date.now(), text });
    timer.current = setTimeout(() => setToast(null), 2200);
  };

  const external = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className={ROW}>
      <span>
        {label}
        <span className="sr-only"> {t("external")}</span>
      </span>
      <span aria-hidden="true" className="text-muted">
        ↗
      </span>
    </a>
  );

  return (
    <div className={cn("flex flex-col gap-3 font-mono text-sm", className)}>
      <h3 className="sr-only">{t("label")}</h3>
      <button type="button" onClick={copy} className={cn(ROW, "bg-surface text-left text-fg")}>
        {/* Named by its visible text ("rayenzalila@… copy"), so voice control can say it. */}
        <span className="min-w-0 truncate">{email}</span>
        <span className="shrink-0 text-muted">
          <span className="sr-only">, </span>
          {t("copy")} <span aria-hidden="true">⧉</span>
        </span>
      </button>
      {external(linkedin, t("linkedin"))}
      {external(github, t("github"))}

      <div className={cn(ROW, "hocus:border-line")}>
        <span>
          {t("cv")} <span className="text-muted">—</span>{" "}
          {(["en", "fr"] as const).map((lang, i) => (
            <span key={lang}>
              {i > 0 && <span className="text-muted"> / </span>}
              {cv.available ? (
                <a
                  href={cv[lang]}
                  download
                  hrefLang={lang}
                  type="application/pdf"
                  className="rz-link hocus:text-signal-fg"
                >
                  {lang.toUpperCase()}
                  <span className="sr-only"> — {t(lang === "en" ? "cvEn" : "cvFr")}</span>
                </a>
              ) : (
                <span aria-disabled="true" className="text-muted">
                  {lang.toUpperCase()}
                </span>
              )}
            </span>
          ))}
          {!cv.available && <span className="text-xs text-cm"> · {t("cvPending")}</span>}
          <span className="text-muted"> · </span>
          <Link href="/cv" className="rz-link hocus:text-signal-fg">
            {t("cvPage")}
            <span className="sr-only"> — {t("cvPageLabel")}</span>
          </Link>
        </span>
        <span aria-hidden="true" className="text-muted">
          ↓
        </span>
      </div>

      <p className="mt-2 text-[13px] text-str">
        <span aria-hidden="true">● </span>
        {tStatus("open")}
      </p>

      {/* Toast: the live region stays mounted so screen readers announce each message. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-14 z-50 flex justify-end"
      >
        <AnimatePresence>
          {toast && (
            <m.p
              key={toast.id}
              initial={enabled ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={enabled ? { opacity: 0, y: 8 } : { opacity: 0, transition: { duration: 0 } }}
              transition={{ duration: 0.2 }}
              className="rounded-lg border border-line bg-surface-2 px-4 py-2.5 font-mono text-xs text-fg shadow-[0_12px_32px_rgb(0_0_0/0.3)]"
            >
              <span aria-hidden="true" className="text-str">
                ✓{" "}
              </span>
              {toast.text}
            </m.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
