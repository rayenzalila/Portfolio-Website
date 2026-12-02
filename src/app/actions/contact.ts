"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Resend } from "resend";
import { autoReplyEmail, ownerEmail } from "@/lib/contact/email";
import { rateLimit } from "@/lib/contact/ratelimit";
import {
  ContactSchema,
  type ContactField,
  type ContactInput,
  type ContactResult,
} from "@/lib/contact/schema";

/**
 * 05 · Run contact form. Order matters:
 * 1. validate with the shared zod schema (never trust the client's own validation),
 * 2. honeypot → pretend success, so bots learn nothing,
 * 3. rate limit per IP,
 * 4. send me the message (reply-to = visitor), then the visitor's auto-reply in their locale.
 *    The auto-reply is best effort: if it fails, the message still counts as delivered.
 */
export async function sendContact(input: ContactInput): Promise<ContactResult> {
  const parsed = ContactSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Partial<Record<ContactField, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as ContactField;
      if (key && !fields[key]) fields[key] = issue.message;
    }
    return { ok: false, error: "invalid", fields };
  }
  const data = parsed.data;
  if (data.website.length > 0) return { ok: true };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const limit = await rateLimit(ip);
  if (!limit.allowed) {
    return { ok: false, error: "rate", retryAfter: Math.max(1, Math.ceil(limit.resetMs / 60000)) };
  }

  const tRun = await getTranslations({ locale: data.locale, namespace: "run" });
  const tMail = await getTranslations({ locale: data.locale, namespace: "email" });
  const typeLabel = (await getTranslations({ locale: "en", namespace: "run" }))(
    `types.${data.type}`,
  );
  const owner = ownerEmail(data, typeLabel);
  const reply = autoReplyEmail(data, {
    subject: tMail("subject"),
    title: tMail("title"),
    greeting: tMail("greeting", { name: data.name }),
    body: tMail("body", { type: tRun(`types.${data.type}`) }),
    quote: tMail("quote"),
    signoff: tMail("signoff"),
  });

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;

  if (process.env.CONTACT_DRY_RUN === "1" || !apiKey || !to || !from) {
    if (process.env.CONTACT_DRY_RUN === "1" || process.env.NODE_ENV !== "production") {
      // Local dev without keys: log instead of sending, so the form can be tried end to end.
      console.info(`[contact] dry run (no email sent)\n${owner.text}`);
      return { ok: true, dryRun: true };
    }
    console.error("[contact] missing RESEND_API_KEY / CONTACT_TO_EMAIL / CONTACT_FROM_EMAIL");
    return { ok: false, error: "send" };
  }

  const resend = new Resend(apiKey);
  try {
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: data.email,
      subject: owner.subject,
      html: owner.html,
      text: owner.text,
    });
    if (error) {
      console.error("[contact] owner email failed:", error.message);
      return { ok: false, error: "send" };
    }
  } catch (e) {
    console.error("[contact] owner email threw:", e);
    return { ok: false, error: "send" };
  }

  try {
    const { error } = await resend.emails.send({
      from,
      to: data.email,
      replyTo: to,
      subject: reply.subject,
      html: reply.html,
      text: reply.text,
    });
    // With Resend's test sender this fails for any address but your own: expected until a
    // domain is verified.
    if (error) console.warn("[contact] auto-reply not sent:", error.message);
  } catch (e) {
    console.warn("[contact] auto-reply threw:", e);
  }

  return { ok: true };
}
