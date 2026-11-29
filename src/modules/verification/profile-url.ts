export type VerifyPlatform = "instagram" | "tiktok" | "youtube";

export type ProfileLink = { platform: VerifyPlatform; url: string; username: string };

const ig = /^\/([A-Za-z0-9._]{1,30})\/?$/;
const tt = /^\/@([A-Za-z0-9._]{1,24})\/?$/;
const yt = /^\/(@[A-Za-z0-9._-]{1,60}|channel\/[A-Za-z0-9_-]{10,40}|c\/[A-Za-z0-9._-]{1,60})\/?$/;
const RESERVED_IG = new Set([
  "p",
  "reel",
  "reels",
  "explore",
  "stories",
  "accounts",
  "tv",
  "direct",
]);

/**
 * Accept only a creator profile link on a known platform (not a post). Query strings and
 * fragments are dropped so the stored link is the plain profile page.
 */
export function normalizeProfileUrl(raw: string): ProfileLink | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  if (host === "instagram.com") {
    const m = ig.exec(u.pathname);
    if (!m || RESERVED_IG.has(m[1]!.toLowerCase())) return null;
    return { platform: "instagram", url: `https://www.instagram.com/${m[1]}/`, username: m[1]! };
  }
  if (host === "tiktok.com") {
    const m = tt.exec(u.pathname);
    return m
      ? { platform: "tiktok", url: `https://www.tiktok.com/@${m[1]}`, username: m[1]! }
      : null;
  }
  if (host === "youtube.com") {
    const m = yt.exec(u.pathname);
    return m
      ? { platform: "youtube", url: `https://www.youtube.com/${m[1]}`, username: m[1]! }
      : null;
  }
  return null;
}
