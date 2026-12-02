import { getLocale, getTranslations } from "next-intl/server";
import { profile } from "@/data/profile";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { ContactLinks } from "./ContactLinks";
import { ContactTerminal } from "./ContactTerminal";

/**
 * 05 · Run — contact. Heading, the `./rayen --hire` terminal form, and the contact column.
 * Everything is server-rendered; without JS the links still work and the form is visible.
 */
export async function Run() {
  const t = await getTranslations("run");
  const locale = (await getLocale()) === "fr" ? "fr" : "en";

  return (
    <SectionShell stage={STAGES[5]} className="border-t border-line pb-30">
      <h2 className="mb-12 font-display text-[clamp(48px,7vw,104px)] leading-[0.95] font-semibold tracking-[-0.02em]">
        {t.rich("title", {
          br: () => <br />,
          dot: (chunks) => <span className="text-signal">{chunks}</span>,
        })}
      </h2>
      <div className="flex flex-wrap gap-8">
        <div className="min-w-0 flex-[999_1_560px]">
          <ContactTerminal locale={locale} email={profile.contact.email} />
        </div>
        <ContactLinks
          email={profile.contact.email}
          linkedin={profile.contact.linkedin}
          github={profile.contact.github}
          cv={profile.cv}
          className="min-w-0 flex-[1_1_300px]"
        />
      </div>
    </SectionShell>
  );
}
