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
  author: "Arsalan",
  authorSite: "https://arsalandev.studio",
  licence: "AGPL-3.0-or-later",
} as const;

const DEFAULT_GITHUB_URL = "https://github.com/arsalan-arshad/nextpart";

/** Public source repository. Override with NEXT_PUBLIC_GITHUB_URL if it moves. */
export function githubUrl(): string {
  const v = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();
  return v && /^https?:\/\/\S+$/.test(v) ? v : DEFAULT_GITHUB_URL;
}

/**
 * Where people send deletion/privacy requests. Set NEXT_PUBLIC_CONTACT_EMAIL; when it is
 * empty the legal pages fall back to the GitHub issues page instead of inventing an inbox.
 */
export function contactEmail(): string | null {
  return normalizeContactEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL);
}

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

/**
 * Accepts `a@b.co`, `"Name <a@b.co>"` and `Name <a@b.co>`; returns the bare address
 * or null when nothing usable is found.
 */
export function normalizeContactEmail(raw: string | undefined | null): string | null {
  if (!raw) return null;
  let v = raw.trim().replace(/^["']|["']$/g, "");
  const angle = v.match(/<([^<>]+)>/);
  if (angle) v = angle[1]!;
  v = v.trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v) ? v : null;
}
