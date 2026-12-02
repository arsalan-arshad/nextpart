/**
 * Covers live in our bucket under thumbs/<40 hex>.<ext> and are saved in the database with the
 * bucket's public link. Some visitors' networks reset connections to that host in Chrome, so pages
 * ask for the same file through our own domain (/media/thumbs/...) instead, which streams it from
 * the bucket. The saved link never changes.
 */
export const MEDIA_FILE = /^[0-9a-f]{40}\.(?:jpg|png|webp|gif|img)$/;

const BUCKET_LINK = /^https:\/\/[^/?#]+\/thumbs\/([0-9a-f]{40}\.(?:jpg|png|webp|gif|img))$/;

/** Our own path for a bucket image link, or null for anything else (YouTube covers, other hosts). */
export function mediaPath(url: string | null | undefined): string | null {
  const file = url ? BUCKET_LINK.exec(url)?.[1] : undefined;
  return file ? `/media/thumbs/${file}` : null;
}
