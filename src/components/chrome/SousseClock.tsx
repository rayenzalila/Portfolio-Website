"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/**
 * Live local time in Sousse. Rendered as "--:--" on the server (the build has no idea what time
 * the visitor will arrive), then filled in on the client and refreshed every 15 s.
 */
export function SousseClock({ timeZone, className }: { timeZone: string; className?: string }) {
  const t = useTranslations("status");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const formatted = now
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(now)
    : "--:--";

  return (
    <time
      dateTime={now?.toISOString()}
      aria-label={`${t("timeLabel")}: ${formatted}`}
      className={className}
    >
      {t("city")} <span className="tabular-nums">{formatted}</span>
    </time>
  );
}
