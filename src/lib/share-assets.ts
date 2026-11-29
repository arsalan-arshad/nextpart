/** Pure builders for the share kit (no React, no Next). */

export function defaultCaption(shortUrl: string): string {
  return `All parts, in order: ${shortUrl}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const STICKER_WIDTH = 1080;
export const STICKER_HEIGHT = 540;

/**
 * Static "Next part →" Story sticker. High contrast, system fonts, 2:1.
 * With `url` the short link is printed small underneath; without it the sticker
 * is clean for overlaying on a Story.
 */
export function stickerSvg(options: { url?: string; label?: string } = {}): string {
  const label = escapeXml(options.label ?? "Next part →");
  const url = options.url ? escapeXml(options.url.replace(/^https?:\/\//, "")) : null;
  const labelY = url ? 285 : 315;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${STICKER_WIDTH}" height="${STICKER_HEIGHT}" viewBox="0 0 ${STICKER_WIDTH} ${STICKER_HEIGHT}" role="img" aria-label="${label}">
<rect x="12" y="12" width="${STICKER_WIDTH - 24}" height="${STICKER_HEIGHT - 24}" rx="90" fill="#ffffff" stroke="#111111" stroke-width="12"/>
<text x="${STICKER_WIDTH / 2}" y="${labelY}" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="150" font-weight="800" fill="#111111">${label}</text>${
    url
      ? `\n<text x="${STICKER_WIDTH / 2}" y="395" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="58" font-weight="600" fill="#333333">${url}</text>`
      : ""
  }
</svg>`;
}
