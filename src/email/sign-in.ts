import { brand } from "@/src/config/brand";
import type { MailMessage } from "@/src/server/mailer";
import { emailShell, esc, textFooter } from "./layout";

export function signInEmail(input: {
  to: string;
  url: string;
  minutes: number;
  siteUrl: string;
}): MailMessage {
  const { url, minutes, siteUrl } = input;
  return {
    to: input.to,
    subject: `Sign in to ${brand.name}`,
    text: `Sign in to ${brand.name}:\n\n${url}\n\nThis link works once and expires in ${minutes} minutes. If you didn't ask for it, ignore this email and nothing happens.${textFooter(siteUrl)}`,
    html: emailShell({
      siteUrl,
      preheader: `Your one-time sign-in link. It expires in ${minutes} minutes.`,
      heading: `Sign in to ${brand.name}`,
      bodyHtml: `<p style="margin:0 0 12px">Tap the button to sign in. There is no password to remember.</p><p style="margin:0">The link works once and expires in ${minutes} minutes.</p>`,
      button: { label: "Sign in", url },
      noteHtml: `If the button doesn't work, paste this link into your browser:<br><span style="word-break:break-all"><a href="${esc(url)}" style="color:#3b3bff">${esc(url)}</a></span><br><br>Didn't ask for this? Ignore this email and nothing happens.`,
    }),
  };
}
