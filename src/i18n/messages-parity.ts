/**
 * Compile-time guard: fails `pnpm typecheck` if messages/fr.json is missing a key from en.json
 * (or has one en.json doesn't). Nothing here runs in the browser.
 */
import type en from "../../messages/en.json";
import type fr from "../../messages/fr.json";

type Paths<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];

type MissingInFr = Exclude<Paths<typeof en>, Paths<typeof fr>>;
type MissingInEn = Exclude<Paths<typeof fr>, Paths<typeof en>>;

export const messagesInSync: [MissingInFr | MissingInEn] extends [never]
  ? true
  : { missingInFr: MissingInFr; missingInEn: MissingInEn } = true;
