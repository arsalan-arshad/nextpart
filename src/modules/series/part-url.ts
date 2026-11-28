import { SeriesError } from "./errors";

export type Platform = "instagram" | "tiktok" | "youtube";

export interface NormalizedPartUrl {
  platform: Platform;
  /** Canonical https URL with tracking parameters removed. */
  url: string;
  /** True when a short link (vm.tiktok.com) must be resolved server-side before saving. */
  needsResolve?: boolean;
}

export type PartUrlCheck =
  { ok: true; value: NormalizedPartUrl } | { ok: false; error: SeriesError };

const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com", "reels.instagram.com"]);
const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com"]);
const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com"]);
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

const TRACKING_PARAMS = new Set([
  "igshid",
  "igsh",
  "fbclid",
  "si",
  "gclid",
  "feature",
  "is_from_webapp",
  "sender_device",
]);

function isTracking(name: string): boolean {
  return name.startsWith("utm_") || TRACKING_PARAMS.has(name);
}

function reject(
  code: "PART_URL_INVALID" | "PART_URL_HOST_NOT_ALLOWED",
  message: string,
): PartUrlCheck {
  return { ok: false, error: new SeriesError(code, message) };
}

const NOT_ALLOWED =
  "Only Instagram, TikTok and YouTube links can be added. Paste the link to your own video.";

function cleanQuery(url: URL, keep: readonly string[] = []): string {
  const kept = new URLSearchParams();
  for (const [name, value] of url.searchParams) {
    if (keep.includes(name) && !isTracking(name)) kept.append(name, value);
  }
  const q = kept.toString();
  return q ? `?${q}` : "";
}

function trimSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export function normalizePartUrl(input: string): PartUrlCheck {
  const raw = input.trim();
  if (!raw) return reject("PART_URL_INVALID", "Paste a video link.");

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return reject("PART_URL_INVALID", "That doesn't look like a link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return reject("PART_URL_HOST_NOT_ALLOWED", NOT_ALLOWED);
  }
  if (url.username || url.password || (url.port && url.port !== "443" && url.port !== "80")) {
    return reject("PART_URL_HOST_NOT_ALLOWED", NOT_ALLOWED);
  }

  const host = url.hostname.toLowerCase();
  const path = trimSlash(url.pathname);

  if (INSTAGRAM_HOSTS.has(host)) {
    if (!/^\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/[\w-]+$/.test(path)) {
      return reject("PART_URL_INVALID", "Paste the link to a specific Instagram reel or post.");
    }
    return { ok: true, value: { platform: "instagram", url: `https://www.instagram.com${path}/` } };
  }

  if (TIKTOK_HOSTS.has(host)) {
    if (!/^\/@[\w.]+\/video\/\d+$/.test(path)) {
      return reject("PART_URL_INVALID", "Paste the link to a specific TikTok video.");
    }
    return { ok: true, value: { platform: "tiktok", url: `https://www.tiktok.com${path}` } };
  }

  if (TIKTOK_SHORT_HOSTS.has(host)) {
    if (!/^\/[\w-]+$/.test(path)) {
      return reject("PART_URL_INVALID", "Paste the link to a specific TikTok video.");
    }
    return {
      ok: true,
      value: { platform: "tiktok", url: `https://vm.tiktok.com${path}/`, needsResolve: true },
    };
  }

  if (YOUTUBE_HOSTS.has(host)) {
    const shorts = /^\/shorts\/([\w-]{6,})$/.exec(path);
    if (shorts?.[1]) {
      return {
        ok: true,
        value: { platform: "youtube", url: `https://www.youtube.com/shorts/${shorts[1]}` },
      };
    }
    const id = url.searchParams.get("v");
    if (path === "/watch" && id && /^[\w-]{6,}$/.test(id)) {
      return {
        ok: true,
        value: {
          platform: "youtube",
          url: `https://www.youtube.com/watch?v=${id}${cleanQuery(url, ["t"]).replace("?", "&")}`,
        },
      };
    }
    return reject("PART_URL_INVALID", "Paste the link to a specific YouTube video or Short.");
  }

  if (host === "youtu.be") {
    const m = /^\/([\w-]{6,})$/.exec(path);
    if (m?.[1]) {
      return {
        ok: true,
        value: { platform: "youtube", url: `https://www.youtube.com/watch?v=${m[1]}` },
      };
    }
    return reject("PART_URL_INVALID", "Paste the link to a specific YouTube video or Short.");
  }

  return reject("PART_URL_HOST_NOT_ALLOWED", NOT_ALLOWED);
}
