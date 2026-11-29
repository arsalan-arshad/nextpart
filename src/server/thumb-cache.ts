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
      const key = `thumbs/${createHash("sha256").update(image.bytes).digest("hex").slice(0, 40)}.${EXT[image.type] ?? "img"}`;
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

/** Returns the URL unchanged when storage is not configured. */
export async function cacheThumbnail(url: string | null): Promise<string | null> {
  if (!url || !storageConfigured()) return url;
  const e = getEnv();
  const client = new AwsClient({
    accessKeyId: e.S3_ACCESS_KEY_ID!,
    secretAccessKey: e.S3_SECRET_ACCESS_KEY!,
    service: "s3",
    region: e.S3_REGION,
  });
  const endpoint = e.S3_ENDPOINT!.replace(/\/+$/, "");
  return createThumbCache({
    publicUrl: e.S3_PUBLIC_URL!,
    put: async (key, image) => {
      const res = await client.fetch(`${endpoint}/${e.S3_BUCKET}/${key}`, {
        method: "PUT",
        body: new Uint8Array(image.bytes),
        headers: {
          "content-type": image.type,
          "cache-control": "public, max-age=31536000, immutable",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`storage PUT failed: ${res.status}`);
    },
  })(url);
}
