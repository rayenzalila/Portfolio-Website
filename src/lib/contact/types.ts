/**
 * Contact form values that the browser needs up front, without zod. The schema itself
 * (schema.ts) is loaded on the form's first validation.
 */
export const CONTACT_TYPES = ["job", "internship", "freelance", "collaboration", "other"] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];
