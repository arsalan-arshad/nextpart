import { buildProfileUrl, buildSeriesUrl, buildShortUrl, stripTrailingSlash } from "@/src/lib/urls";

/**
 * The only branding module. Strings and URL helpers live here so the series
 * domain can later move into CreatorOps without carrying the NextPart name.
 */
export const brand = {
  name: "NextPart",
  tagline: "Ordered series pages for multi-part Reels and Shorts.",
  description:
    "Group your multi-part Reels, TikToks and YouTube Shorts into one ordered page, so viewers can always find the next part.",
} as const;

const DEFAULT_ORIGIN = "http://localhost:3000";

// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them at build time.
export function appOrigin(): string {
  return stripTrailingSlash(process.env.NEXT_PUBLIC_APP_URL || DEFAULT_ORIGIN);
}

export function shortOrigin(): string {
  return stripTrailingSlash(process.env.NEXT_PUBLIC_SHORT_URL || DEFAULT_ORIGIN);
}

export function seriesUrl(handle: string, slug: string): string {
  return buildSeriesUrl(appOrigin(), handle, slug);
}

export function profileUrl(handle: string): string {
  return buildProfileUrl(appOrigin(), handle);
}

export function shortUrl(code: string): string {
  return buildShortUrl(shortOrigin(), code);
}
