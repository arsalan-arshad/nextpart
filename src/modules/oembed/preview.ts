import { z } from "zod";
import type { Platform } from "../series/part-url";

/** What the dashboard shows after trying to fetch a preview. Never throws. */
export type PreviewResult =
  | { status: "fetched"; title: string | null; thumbnailUrl: string | null }
  | {
      status: "unavailable";
      reason: "no_token" | "timeout" | "failed" | "bad_response";
      /** HTTP status of the provider's answer, when there was one (for logs and messages). */
      httpStatus?: number;
    };

const oembedSchema = z.object({
  title: z.string().optional(),
  thumbnail_url: z.string().optional(),
});

export interface PreviewDeps {
  fetch: typeof fetch;
  instagramToken?: string;
  timeoutMs?: number;
}

function endpoint(platform: Platform, url: string, token?: string): string | null {
  const q = encodeURIComponent(url);
  switch (platform) {
    case "youtube":
      return `https://www.youtube.com/oembed?format=json&url=${q}`;
    case "tiktok":
      return `https://www.tiktok.com/oembed?url=${q}`;
    case "instagram":
      return token
        ? `https://graph.facebook.com/v21.0/instagram_oembed?omitscript=true&url=${q}&access_token=${encodeURIComponent(token)}`
        : null;
  }
}

/** YouTube serves a cover for any video id at a fixed public address, with no API call. */
export function youtubeThumbnail(url: string): string | null {
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname === "youtu.be") id = u.pathname.slice(1);
    else if (u.pathname.startsWith("/shorts/")) id = u.pathname.split("/")[2] ?? null;
    else id = u.searchParams.get("v");
    return id && /^[\w-]{6,20}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  } catch {
    return null;
  }
}

/** Providers may redirect (for example to a canonical host); follow only https hops on these hosts. */
const REDIRECT_HOSTS = /(^|\.)(youtube\.com|tiktok\.com|facebook\.com)$/;

async function get(
  doFetch: typeof fetch,
  target: string,
  timeoutMs: number,
  hops = 2,
): Promise<Response> {
  const res = await doFetch(target, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: "application/json",
      "User-Agent": "NextPart/1.0 (+https://nextpart.arsalandev.studio)",
    },
    redirect: "manual",
  });
  const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
  if (location && hops > 0) {
    try {
      const next = new URL(location, target);
      if (next.protocol === "https:" && REDIRECT_HOSTS.test(next.hostname)) {
        return get(doFetch, next.toString(), timeoutMs, hops - 1);
      }
    } catch {
      /* fall through to the failed response */
    }
  }
  return res;
}

function httpsOrNull(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Official oEmbed only, on a URL the creator pasted (already allowlisted + normalised).
 * Instagram is attempted only with a token. Any failure is a soft "unavailable".
 */
export async function fetchPreview(
  platform: Platform,
  url: string,
  deps: PreviewDeps,
): Promise<PreviewResult> {
  const target = endpoint(platform, url, deps.instagramToken);
  if (!target) return { status: "unavailable", reason: "no_token" };

  try {
    const res = await get(deps.fetch, target, deps.timeoutMs ?? 8000);
    if (!res.ok) {
      console.warn(`oembed ${platform} answered ${res.status}`);
      return fallback(platform, url, { status: "unavailable", reason: "failed", httpStatus: res.status });
    }
    const parsed = oembedSchema.safeParse(await res.json());
    if (!parsed.success) {
      return fallback(platform, url, { status: "unavailable", reason: "bad_response" });
    }
    const title = parsed.data.title?.trim().slice(0, 200) || null;
    const thumbnailUrl =
      httpsOrNull(parsed.data.thumbnail_url) ?? (platform === "youtube" ? youtubeThumbnail(url) : null);
    if (!title && !thumbnailUrl) {
      return fallback(platform, url, { status: "unavailable", reason: "bad_response" });
    }
    return { status: "fetched", title, thumbnailUrl };
  } catch (error) {
    const timedOut =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    console.warn(`oembed ${platform} ${timedOut ? "timed out" : "failed"}`, error);
    return fallback(platform, url, { status: "unavailable", reason: timedOut ? "timeout" : "failed" });
  }
}

/** When the provider says nothing, YouTube still has a predictable cover; use it (title stays manual). */
function fallback(
  platform: Platform,
  url: string,
  unavailable: Extract<PreviewResult, { status: "unavailable" }>,
): PreviewResult {
  if (platform === "youtube") {
    const thumbnailUrl = youtubeThumbnail(url);
    if (thumbnailUrl) return { status: "fetched", title: null, thumbnailUrl };
  }
  return unavailable;
}
