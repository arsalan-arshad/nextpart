import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { getEnv } from "@/src/server/env";
import { fetchImage, type FetchedImage } from "@/src/server/safe-fetch";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function thumbKey(image: FetchedImage): string {
  return `thumbs/${createHash("sha256").update(image.bytes).digest("hex").slice(0, 40)}.${EXT[image.type] ?? "img"}`;
}

export type ThumbCacheDeps = {
  publicUrl: string;
  put: (key: string, image: FetchedImage) => Promise<void>;
  fetchImage?: typeof fetchImage;
};

/**
 * Copy a remote thumbnail into our own storage and return the stable URL. Content-addressed
 * (same image, same key). On any failure the original URL is returned, so saving a part never
 * depends on storage being up.
 */
export function createThumbCache(deps: ThumbCacheDeps) {
  const base = deps.publicUrl.replace(/\/+$/, "");
  const fetcher = deps.fetchImage ?? fetchImage;
  return async function cacheThumbnail(url: string | null): Promise<string | null> {
    if (!url || url.startsWith(`${base}/`)) return url;
    try {
      const image = await fetcher(url);
      if (!image) return url;
      const key = thumbKey(image);
      await deps.put(key, image);
      return `${base}/${key}`;
    } catch (error) {
      console.error("thumbnail cache failed", error);
      return url;
    }
  };
}

/** True when all S3_* settings needed for uploads are present. */
export function storageConfigured(): boolean {
  const e = getEnv();
  return Boolean(
    e.S3_ENDPOINT && e.S3_BUCKET && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY && e.S3_PUBLIC_URL,
  );
}

function storage() {
  if (!storageConfigured()) return null;
  const e = getEnv();
  const client = new AwsClient({
    accessKeyId: e.S3_ACCESS_KEY_ID!,
    secretAccessKey: e.S3_SECRET_ACCESS_KEY!,
    service: "s3",
    region: e.S3_REGION,
  });
  const endpoint = e.S3_ENDPOINT!.replace(/\/+$/, "");
  return {
    publicUrl: e.S3_PUBLIC_URL!,
    remove: async (key: string) => {
      const res = await client.fetch(`${endpoint}/${e.S3_BUCKET}/${key}`, {
        method: "DELETE",
        signal: AbortSignal.timeout(8000),
      });
      // S3/R2 answer 204 for a delete, and also when the object is already gone.
      if (!res.ok && res.status !== 404) throw new Error(`storage DELETE failed: ${res.status}`);
    },
    put: async (key: string, image: FetchedImage) => {
      // One quick retry: R2 occasionally answers 5xx or drops a connection, and the creator
      // would otherwise see "saving it failed on our side" for an upload that works a second later.
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 300));
        try {
          const res = await client.fetch(`${endpoint}/${e.S3_BUCKET}/${key}`, {
            method: "PUT",
            body: new Uint8Array(image.bytes),
            headers: {
              "content-type": image.type,
              "cache-control": "public, max-age=31536000, immutable",
            },
            signal: AbortSignal.timeout(8000),
          });
          if (res.ok) {
            lastError = null;
            break;
          }
          lastError = new Error(`storage PUT failed: ${res.status}`);
          if (res.status < 500 && res.status !== 429) break; // our request is wrong; retrying won't help
        } catch (error) {
          lastError = error;
        }
      }
      if (lastError) throw lastError;
      // Same bytes always mean the same link. If this file was deleted earlier and anyone asked
      // for the link since, Cloudflare cached that 404 and would keep serving it for a while.
      await purgeEdgeCache(`${e.S3_PUBLIC_URL!.replace(/\/+$/, "")}/${key}`);
    },
  };
}

/** Returns the URL unchanged when storage is not configured. */
export async function cacheThumbnail(url: string | null): Promise<string | null> {
  const s = url ? storage() : null;
  if (!url || !s) return url;
  return createThumbCache(s)(url);
}

/** Store an image we already hold (a creator upload). Returns null when storage is off or fails. */
export async function storeUploadedImage(image: FetchedImage): Promise<string | null> {
  const s = storage();
  if (!s) return null;
  try {
    const key = thumbKey(image);
    await s.put(key, image);
    return `${s.publicUrl.replace(/\/+$/, "")}/${key}`;
  } catch (error) {
    console.error("thumbnail upload failed", error);
    return null;
  }
}

/** True when the link points into our own bucket (so an "uploaded" source claim is believable). */
export function isOwnStorageUrl(url: string | null): boolean {
  const base = getEnv().S3_PUBLIC_URL?.replace(/\/+$/, "");
  return Boolean(url && base && url.startsWith(`${base}/`));
}

const OWN_KEY = /^thumbs\/[0-9a-f]{40}\.(jpg|png|webp|gif|img)$/;

/** The bucket key behind one of our own image links, or null for anything else. */
export function ownedKey(url: string | null, publicUrl: string | undefined): string | null {
  const base = publicUrl?.replace(/\/+$/, "");
  if (!url || !base || !url.startsWith(`${base}/`)) return null;
  const key = url.slice(base.length + 1);
  return OWN_KEY.test(key) ? key : null;
}

/**
 * Ask Cloudflare to drop its cached copy of a deleted image (the files are cached for a year, so
 * without this the edge keeps answering 200 for a while). Best effort; no-op when not configured.
 */
export async function purgeEdgeCache(url: string): Promise<boolean> {
  const e = getEnv();
  if (!e.CLOUDFLARE_ZONE_ID || !e.CLOUDFLARE_API_TOKEN) return false;
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${e.CLOUDFLARE_ZONE_ID}/purge_cache`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${e.CLOUDFLARE_API_TOKEN}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ files: [url] }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw new Error(`purge failed: ${res.status}`);
    return true;
  } catch (error) {
    console.error("thumbnail cache purge failed", error);
    return false;
  }
}

/** Delete one stored image. Returns false when it is not ours, storage is off, or the call fails. */
export async function deleteStoredImage(url: string | null): Promise<boolean> {
  const s = storage();
  const key = ownedKey(url, getEnv().S3_PUBLIC_URL);
  if (!s || !key) return false;
  try {
    await s.remove(key);
    await purgeEdgeCache(url!);
    return true;
  } catch (error) {
    console.error("thumbnail delete failed", error);
    return false;
  }
}
