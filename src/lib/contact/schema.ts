import * as z from "zod/mini";

/**
 * Contact form contract, shared by the client (react-hook-form resolver) and the Server Action.
 * Error messages are i18n keys under `run.errors` (e.g. "name.short"), translated in the UI.
 * Written with zod/mini (same validation, functional checks): it ships to the browser with
 * the form, and the full zod build would add ~60 KB gz to the home page.
 */

import { CONTACT_TYPES } from "./types";

export { CONTACT_TYPES, type ContactType } from "./types";

export const ContactSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(2, "name.short"), z.maxLength(80, "name.long")),
  email: z.pipe(
    z.string().check(z.trim(), z.maxLength(254, "email.invalid")),
    z.email("email.invalid"),
  ),
  company: z.string().check(z.trim(), z.maxLength(100, "company.long")),
  type: z.enum(CONTACT_TYPES, "type.required"),
  message: z
    .string()
    .check(z.trim(), z.minLength(10, "message.short"), z.maxLength(2000, "message.long")),
  /** Honeypot: hidden from people, filled by bots. Checked on the server, never shown as an error. */
  website: z.string().check(z.maxLength(500)),
  locale: z.enum(["en", "fr"]),
});

export type ContactInput = z.input<typeof ContactSchema>;
export type ContactData = z.output<typeof ContactSchema>;
export type ContactField = "name" | "email" | "company" | "type" | "message";

export type ContactResult =
  | { ok: true; dryRun?: boolean }
  | {
      ok: false;
      error: "invalid" | "rate" | "send";
      /** Minutes until the rate limit resets. */
      retryAfter?: number;
      /** Field → error key, for "invalid". */
      fields?: Partial<Record<ContactField, string>>;
    };
