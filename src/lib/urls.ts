/**
 * Pure URL builders. Origins are passed in so this file never reads env
 * and never hard-codes a domain. See src/config/brand.ts for the env-backed wrappers.
 */

export function stripTrailingSlash(origin: string): string {
  return origin.replace(/\/+$/, "");
}

export function buildSeriesUrl(appOrigin: string, handle: string, slug: string): string {
  return `${stripTrailingSlash(appOrigin)}/@${handle}/${slug}`;
}

export function buildProfileUrl(appOrigin: string, handle: string): string {
  return `${stripTrailingSlash(appOrigin)}/@${handle}`;
}

export function buildShortUrl(shortOrigin: string, code: string): string {
  return `${stripTrailingSlash(shortOrigin)}/${code}`;
}
