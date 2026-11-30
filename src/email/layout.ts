import { brand } from "@/src/config/brand";

export function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type EmailShell = {
  /** Hidden preview line shown next to the subject in inboxes. */
  preheader: string;
  heading: string;
  /** Trusted, already-escaped HTML paragraphs. */
  bodyHtml: string;
  button?: { label: string; url: string };
  /** Small print under the card (already-escaped HTML), e.g. why they got this email. */
  noteHtml?: string;
  siteUrl: string;
};

const INK = "#0f1226";
const BLUE = "#3b3bff";
const TAPE = "#ffd23f";
const MUTED = "#4a4f69";

/**
 * One table-based layout for every email we send. Inline styles only, no images (many mail
 * clients block them), and system fonts so it renders the same everywhere.
 */
export function emailShell(input: EmailShell): string {
  const site = esc(input.siteUrl);
  const author = esc(brand.authorSite);
  const host = esc(input.siteUrl.replace(/^https?:\/\//, ""));
  const authorHost = esc(brand.authorSite.replace(/^https?:\/\//, ""));
  const button = input.button
    ? `<tr><td style="padding:8px 0 24px"><a href="${esc(input.button.url)}" style="display:inline-block;background:${BLUE};color:#ffffff;font-weight:600;font-size:16px;line-height:1;text-decoration:none;padding:15px 26px;border-radius:12px">${esc(input.button.label)}</a></td></tr>`
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(input.heading)}</title></head>
<body style="margin:0;padding:0;background:#f5f6fa">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f5f6fa">${esc(input.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6fa;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${INK}">
<tr><td style="padding:0 4px 18px"><a href="${site}" style="text-decoration:none;color:${INK};font-size:22px;font-weight:800;letter-spacing:-0.02em"><span style="display:inline-block;background:${BLUE};color:#ffffff;border-radius:9px;padding:5px 9px;margin-right:8px;font-size:16px">N</span>${esc(brand.name)}</a></td></tr>
<tr><td style="background:#ffffff;border:1px solid #d9dcea;border-radius:18px;padding:32px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="padding-bottom:6px"><span style="display:inline-block;width:44px;height:6px;border-radius:3px;background:${TAPE}"></span></td></tr>
<tr><td style="font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.02em;padding:10px 0 14px">${esc(input.heading)}</td></tr>
<tr><td style="font-size:16px;line-height:1.55;color:${MUTED};padding-bottom:20px">${input.bodyHtml}</td></tr>
${button}
${input.noteHtml ? `<tr><td style="font-size:13px;line-height:1.5;color:${MUTED};border-top:1px solid #eceef6;padding-top:16px">${input.noteHtml}</td></tr>` : ""}
</table></td></tr>
<tr><td style="padding:20px 8px 0;font-size:13px;line-height:1.6;color:${MUTED};text-align:center">
<a href="${site}" style="color:${INK};font-weight:600;text-decoration:none">${esc(brand.name)}</a>: ordered series pages for multi-part Reels, TikToks and YouTube Shorts. Free and open source.<br>
<a href="${site}" style="color:${MUTED}">${host}</a> &nbsp;|&nbsp; Built by ${esc(brand.author)} at <a href="${author}" style="color:${MUTED}">${authorHost}</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

/** Plain-text footer matching the HTML one. */
export function textFooter(siteUrl: string): string {
  return `\n--\n${brand.name}: ordered series pages for multi-part Reels, TikToks and YouTube Shorts.\n${siteUrl}\nBuilt by ${brand.author}, ${brand.authorSite}`;
}
