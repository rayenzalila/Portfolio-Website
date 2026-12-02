import { describe, expect, it } from "vitest";
import { autoReplyEmail, escapeHtml, ownerEmail } from "./email";
import { memoryLimit } from "./ratelimit";
import { ContactSchema } from "./schema";

const valid = {
  name: "Amira",
  email: " amira@company.tn ",
  company: "",
  type: "freelance",
  message: "We have a web app idea.",
  website: "",
  locale: "en",
} as const;

describe("ContactSchema", () => {
  it("accepts and trims a valid message", () => {
    const r = ContactSchema.parse(valid);
    expect(r.email).toBe("amira@company.tn");
  });
  it("returns i18n keys as messages", () => {
    const r = ContactSchema.safeParse({
      ...valid,
      name: "A",
      email: "nope",
      type: undefined,
      message: "hi",
    });
    expect(r.success).toBe(false);
    const msgs = Object.fromEntries(r.error!.issues.map((i) => [i.path[0], i.message]));
    expect(msgs).toMatchObject({
      name: "name.short",
      email: "email.invalid",
      type: "type.required",
      message: "message.short",
    });
  });
});

describe("memoryLimit", () => {
  it("allows 5 per 10 minutes per key, then reports the reset", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 5; i++) expect(memoryLimit("ip-a", t0 + i).allowed).toBe(true);
    const blocked = memoryLimit("ip-a", t0 + 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.resetMs).toBe(10 * 60_000 - 60_000);
    expect(memoryLimit("ip-b", t0).allowed).toBe(true);
    expect(memoryLimit("ip-a", t0 + 10 * 60_000 + 5).allowed).toBe(true);
  });
});

describe("emails", () => {
  it("escapes visitor input", () => {
    expect(escapeHtml(`<b>"x" & 'y'</b>`)).toBe(
      "&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;",
    );
    const d = ContactSchema.parse({ ...valid, name: "<script>x</script>" });
    const m = ownerEmail(d, "freelance project");
    expect(m.html).not.toContain("<script>");
    expect(m.subject).toBe("[portfolio] freelance project · <script>x</script>");
    expect(m.text).toContain("type:    freelance project");
  });
  it("builds the auto-reply in the visitor's locale", () => {
    const d = ContactSchema.parse({ ...valid, locale: "fr" });
    const r = autoReplyEmail(d, {
      subject: "Message bien reçu",
      title: "message reçu",
      greeting: "Bonjour Amira,",
      body: "Merci.",
      quote: "// votre message",
      signoff: "— Rayen",
    });
    expect(r.html).toContain('lang="fr"');
    expect(r.text.startsWith("Bonjour Amira,")).toBe(true);
  });
});
