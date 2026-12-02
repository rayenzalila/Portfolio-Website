import type { ContactData } from "./schema";

/**
 * Email templates for the contact form: plain inline-styled HTML (what email clients render
 * reliably) plus a text version. Every visitor-supplied value is escaped.
 */

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

function shell(title: string, body: string, lang: string): string {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#F4F2EC;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F2EC;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #D6D2C8;border-radius:12px;">
<tr><td style="padding:20px 24px;border-bottom:1px solid #D6D2C8;font-family:${MONO};font-size:13px;color:#6B6875;">
<span style="color:#141418;">&lt;rz/&gt;</span>&nbsp;&nbsp;${escapeHtml(title)}
</td></tr>
${body}
<tr><td style="padding:16px 24px;border-top:1px solid #D6D2C8;font-family:${MONO};font-size:12px;color:#256B30;">exit 0</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function row(label: string, value: string): string {
  return `<tr>
<td style="padding:6px 16px 6px 0;font-family:${MONO};font-size:12px;color:#6B6875;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
<td style="padding:6px 0;font-family:${SANS};font-size:15px;color:#141418;">${value}</td>
</tr>`;
}

function messageBlock(message: string): string {
  return `<div style="margin-top:20px;padding:16px;background:#F4F2EC;border-left:3px solid #FF4D2E;border-radius:4px;font-family:${SANS};font-size:15px;line-height:1.6;color:#141418;white-space:pre-wrap;">${escapeHtml(message)}</div>`;
}

/** The notification I receive. */
export function ownerEmail(d: ContactData, typeLabel: string) {
  const subject = `[portfolio] ${typeLabel} · ${d.name}${d.company ? ` (${d.company})` : ""}`;
  const mail = escapeHtml(d.email);
  const body = `<tr><td style="padding:24px;">
<p style="margin:0 0 16px;font-family:${MONO};font-size:13px;color:#6B6875;">$ ./rayen --hire</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row("name", escapeHtml(d.name))}
${row("email", `<a href="mailto:${mail}" style="color:#B83218;">${mail}</a>`)}
${d.company ? row("company", escapeHtml(d.company)) : ""}
${row("type", escapeHtml(typeLabel))}
${row("locale", d.locale)}
</table>
${messageBlock(d.message)}
<p style="margin:20px 0 0;font-family:${SANS};font-size:13px;color:#6B6875;">Reply to this email to answer ${escapeHtml(d.name)} directly.</p>
</td></tr>`;
  const text = [
    "$ ./rayen --hire",
    `name:    ${d.name}`,
    `email:   ${d.email}`,
    d.company ? `company: ${d.company}` : null,
    `type:    ${typeLabel}`,
    `locale:  ${d.locale}`,
    "",
    d.message,
  ]
    .filter((l) => l !== null)
    .join("\n");
  return { subject, html: shell("new message", body, "en"), text };
}

export type AutoReplyCopy = {
  subject: string;
  title: string;
  greeting: string;
  body: string;
  quote: string;
  signoff: string;
};

/** The auto-reply the visitor receives, in their language. */
export function autoReplyEmail(d: ContactData, copy: AutoReplyCopy) {
  const body = `<tr><td style="padding:24px;font-family:${SANS};font-size:15px;line-height:1.6;color:#141418;">
<p style="margin:0 0 12px;">${escapeHtml(copy.greeting)}</p>
<p style="margin:0 0 20px;">${escapeHtml(copy.body)}</p>
<p style="margin:0;font-family:${MONO};font-size:12px;color:#6B6875;">${escapeHtml(copy.quote)}</p>
${messageBlock(d.message)}
<p style="margin:20px 0 0;">${escapeHtml(copy.signoff)}</p>
</td></tr>`;
  const text = [copy.greeting, "", copy.body, "", copy.quote, d.message, "", copy.signoff].join(
    "\n",
  );
  return { subject: copy.subject, html: shell(copy.title, body, d.locale), text };
}
