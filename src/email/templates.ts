import type { MailMessage } from "@/src/server/mailer";
import { partLabel } from "@/src/modules/series/part-title";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(body: string, unsubscribeUrl: string): string {
  return `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;line-height:1.5">${body}<p style="color:#666;font-size:12px;margin-top:24px">You get this because you asked to follow a series. <a href="${esc(unsubscribeUrl)}">Unsubscribe</a>.</p></div>`;
}

export function confirmFollowEmail(input: {
  to: string;
  seriesTitle: string;
  confirmUrl: string;
  unsubscribeUrl: string;
}): MailMessage {
  const { seriesTitle, confirmUrl, unsubscribeUrl } = input;
  return {
    to: input.to,
    subject: `Confirm: follow "${seriesTitle}"`,
    text: `Someone (hopefully you) asked to be emailed when new parts of "${seriesTitle}" are added.\n\nConfirm: ${confirmUrl}\n\nIf this wasn't you, ignore this email and nothing happens.\nUnsubscribe: ${unsubscribeUrl}`,
    html: wrap(
      `<p>Someone (hopefully you) asked to be emailed when new parts of <strong>${esc(seriesTitle)}</strong> are added.</p><p><a href="${esc(confirmUrl)}">Confirm</a></p><p>If this wasn't you, ignore this email and nothing happens.</p>`,
      unsubscribeUrl,
    ),
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export function partAddedEmail(input: {
  to: string;
  seriesTitle: string;
  partPosition: number;
  partTitle: string | null;
  seriesUrl: string;
  unsubscribeUrl: string;
}): MailMessage {
  const { seriesTitle, partPosition, seriesUrl, unsubscribeUrl } = input;
  const label = partLabel(partPosition, input.partTitle);
  return {
    to: input.to,
    subject: `New part of "${seriesTitle}"`,
    text: `${label} was just added to "${seriesTitle}".\n\nSee it: ${seriesUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: wrap(
      `<p><strong>${esc(label)}</strong> was just added to <strong>${esc(seriesTitle)}</strong>.</p><p><a href="${esc(seriesUrl)}">See it</a></p>`,
      unsubscribeUrl,
    ),
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
