export const EVENT_TYPES = ["page_view", "part_click"] as const;
export type AnalyticsEventType = (typeof EVENT_TYPES)[number];

export const REFERRER_MAX_LENGTH = 200;

/**
 * Start (00:00:00.000 UTC) of the UTC calendar day containing `date`. Page views are
 * deduped per (series, visitor, this day), so the boundary must not depend on the
 * server's local time zone.
 */
export function utcDayStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Reduce a Referer header to origin + path: no query string, no fragment, no
 * credentials. Non-http(s) or unparseable values yield null. Capped in length.
 */
export function truncateReferrer(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const value = `${url.origin}${url.pathname}`;
  return value.slice(0, REFERRER_MAX_LENGTH);
}
