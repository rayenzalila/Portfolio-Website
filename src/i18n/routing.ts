import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "fr"],
  defaultLocale: "en",
  // Every URL carries its locale (/en/..., /fr/...), so each page has one canonical address per language.
  localePrefix: "always",
});

export type AppLocale = (typeof routing.locales)[number];
