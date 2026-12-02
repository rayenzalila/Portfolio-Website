import { getTranslations } from "next-intl/server";
import { profile } from "@/data/profile";
import { StageLink } from "./StageLink";

/**
 * Build-time year, cached (Cache Components forbids reading the clock while prerendering
 * outside a cache scope). It refreshes whenever the cache entry does, at the latest on deploy.
 */
async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

const LINK = "underline-offset-4 hover:text-fg hover:underline";

/** `exit 0` footer, as in the mockup: status · ©, credit, links, back to source. */
export async function Footer() {
  const t = await getTranslations("footer");
  const year = await currentYear();

  return (
    <footer className="mx-auto print:hidden flex max-w-[1320px] flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-t border-line px-4 pt-7 pb-18 font-mono text-xs text-muted md:px-10">
      <span>
        <span className="text-str">{t("exit")}</span>
        <span aria-hidden="true">&nbsp;·&nbsp;</span>
        {t("copyright", { year })}
      </span>
      <span>{t("built")}</span>
      <nav aria-label={t("links")} className="flex gap-4">
        <a href={profile.contact.github} target="_blank" rel="noopener noreferrer" className={LINK}>
          GitHub
        </a>
        <a
          href={profile.contact.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          LinkedIn
        </a>
        <a href={`mailto:${profile.contact.email}`} className={LINK}>
          email
        </a>
      </nav>
      <StageLink stage="source" className="underline underline-offset-4 hover:text-fg">
        {t("back")}
      </StageLink>
    </footer>
  );
}
