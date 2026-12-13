/**
 * "Ana wants to connect on My Gift Lockers": the email sent when someone asks to connect by
 * email address. Same look as the reminder emails. The same email goes out whether or not the
 * address already has an account (the link works either way), so it never reveals who's a user.
 */
import { defaultT, type Tr } from "./i18n";

export interface ConnectEmail {
  subject: string;
  text: string;
  html: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildConnectEmail(opts: { fromName: string; toName?: string; url: string; twoWay?: boolean; t?: Tr }): ConnectEmail {
  const t = opts.t ?? defaultT;
  const from = opts.fromName.trim() || t("connectEmail.someone");
  const first = from.split(" ")[0]!;
  const hi = opts.toName?.trim() ? t("email.hi", { name: opts.toName.trim().split(" ")[0]! }) : t("email.hiAnon");
  const subject = t("connectEmail.subject", { name: from });
  const lines = [t("connectEmail.body", { name: from }), opts.twoWay ? t("connectEmail.twoWay", { name: first }) : "", t("connectEmail.youChoose")].filter(Boolean);

  const text = [hi, "", ...lines.flatMap((l) => [l, ""]), t("connectEmail.ctaText", { url: opts.url }), "", "—", t("connectEmail.why", { name: from })].join("\n");

  const html = `<!doctype html><html lang="${t.locale}"><body style="margin:0;background:#fff7f3;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px">
    <table role="presentation" width="100%" style="max-width:520px" cellpadding="0" cellspacing="0">
      <tr><td style="padding-bottom:18px;font-size:20px;font-weight:700;color:#3b2f52"><span style="color:#e9779f">My</span> Gift Lockers</td></tr>
      <tr><td style="padding:22px;background:#ffffff;border-radius:20px">
        <p style="margin:0 0 12px;font-size:15px;color:#3b2f52">${esc(hi)}</p>
        <p style="margin:0 0 10px;font-size:20px;font-weight:700;color:#3b2f52">${esc(subject)}</p>
        ${lines.map((l) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#6b5f80">${esc(l)}</p>`).join("")}
        <p style="margin:18px 0 0"><a href="${esc(opts.url)}" style="display:inline-block;background:#4a3b66;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(t("connectEmail.cta", { name: first }))}</a></p>
      </td></tr>
      <tr><td style="padding-top:18px;font-size:12px;color:#8a7f9c">${esc(t("connectEmail.why", { name: from }))}</td></tr>
    </table>
  </td></tr></table></body></html>`;

  return { subject, text, html };
}
