import { getLocale, getTranslations } from "next-intl/server";
import { profile } from "@/data/profile";
import { STAGES } from "@/lib/stages";
import { SectionShell } from "../SectionShell";
import { CvMenu } from "./CvMenu";
import { HeroStage } from "./HeroStage";
import { buildHeroSource } from "./source";

/**
 * 00 · Source. Server component: writes rayen.zl, lexes it and renders every word as HTML,
 * so the hero is complete without JS. <HeroStage> only adds the motion layer on top.
 */
export async function Hero() {
  const t = await getTranslations("hero");
  const tStatus = await getTranslations("status");
  const locale = await getLocale();

  const label = t("label", {
    city: profile.location.city.toLowerCase(),
    country: t("country"),
  });

  const source = buildHeroSource({
    comment: label,
    firstName: profile.firstName,
    lastName: profile.lastName,
    builds: profile.builds,
    stack: profile.stack,
    status: tStatus("open"),
  });

  return (
    <SectionShell
      stage={STAGES[0]}
      labelSuffix={label}
      className="flex flex-col justify-center pt-14 pb-16 sm:pt-20 lg:min-h-[calc(100svh-var(--header-h)-2.25rem)] lg:pt-16"
    >
      <HeroStage
        source={source}
        firstName={profile.firstName}
        lastName={profile.lastName}
        cvMenu={<CvMenu locale={locale} />}
      />
    </SectionShell>
  );
}
