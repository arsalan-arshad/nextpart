import { z } from "zod";
import type { Platform } from "../series/part-url";

/** What the dashboard shows after trying to fetch a preview. Never throws. */
export type PreviewResult =
  | { status: "fetched"; title: string | null; thumbnailUrl: string | null }
  | { status: "unavailable"; reason: "no_token" | "timeout" | "failed" | "bad_response" };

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
    const res = await deps.fetch(target, {
      signal: AbortSignal.timeout(deps.timeoutMs ?? 4000),
      headers: { Accept: "application/json" },
      redirect: "error",
    });
    if (!res.ok) return { status: "unavailable", reason: "failed" };
    const parsed = oembedSchema.safeParse(await res.json());
    if (!parsed.success) return { status: "unavailable", reason: "bad_response" };
    const title = parsed.data.title?.trim().slice(0, 200) || null;
    const thumbnailUrl = httpsOrNull(parsed.data.thumbnail_url);
    if (!title && !thumbnailUrl) return { status: "unavailable", reason: "bad_response" };
    return { status: "fetched", title, thumbnailUrl };
  } catch (error) {
    const timedOut =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return { status: "unavailable", reason: timedOut ? "timeout" : "failed" };
  }
}
