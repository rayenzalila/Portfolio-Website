import type { AppLocale } from "@/i18n/routing";
import type messages from "../messages/en.json";

/**
 * Typed next-intl: `useTranslations("status")` autocompletes keys from messages/en.json,
 * and a missing or misspelled key is a TypeScript error.
 */
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}
