import { z } from "zod";

/**
 * Contact form contract, shared by the client (react-hook-form resolver) and the Server Action.
 * Error messages are i18n keys under `run.errors` (e.g. "name.short"), translated in the UI.
 */

export const CONTACT_TYPES = ["job", "internship", "freelance", "collaboration", "other"] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export const ContactSchema = z.object({
  name: z.string().trim().min(2, "name.short").max(80, "name.long"),
  email: z.string().trim().max(254, "email.invalid").pipe(z.email("email.invalid")),
  company: z.string().trim().max(100, "company.long"),
  type: z.enum(CONTACT_TYPES, "type.required"),
  message: z.string().trim().min(10, "message.short").max(2000, "message.long"),
  /** Honeypot: hidden from people, filled by bots. Checked on the server, never shown as an error. */
  website: z.string().max(500),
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
