/**
 * Cover links must point at an image, not at a post page. A pasted Reel, TikTok or YouTube
 * page URL can never render inside an <img>, so reject those and let callers fall back.
 */
const PAGE_HOSTS = [
  "instagram.com",
  "tiktok.com",
  "youtube.com",
  "youtu.be",
  "facebook.com",
  "fb.watch",
];

function onHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function looksLikeImageUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  // CDN hosts (cdninstagram.com, ytimg.com, tiktokcdn.com, fbcdn.net) are not in this list.
  return !PAGE_HOSTS.some((d) => onHost(host, d));
}

/** The cover to show: the series cover if usable, else the first part's thumbnail, else null. */
export function pickCover(
  coverUrl: string | null | undefined,
  firstThumbnail: string | null | undefined,
): string | null {
  if (looksLikeImageUrl(coverUrl)) return coverUrl!;
  if (looksLikeImageUrl(firstThumbnail)) return firstThumbnail!;
  return null;
}
