import { eq } from "drizzle-orm";
import { parts, series } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getEnv } from "@/src/server/env";
import { deleteStoredImage, ownedKey } from "@/src/server/thumb-cache";

/**
 * Remove images from the bucket once nothing points at them any more. Files are named by their
 * content, so two series (or two creators) can share one file; it is deleted only when no series
 * cover and no part thumbnail still uses it. Best effort: it never throws, so saving a change
 * never fails because storage is down. Call it after the database change has been written.
 */
export async function releaseImages(urls: Array<string | null | undefined>): Promise<void> {
  try {
    const publicUrl = getEnv().S3_PUBLIC_URL;
    const candidates = [...new Set(urls)].filter(
      (u): u is string => Boolean(u) && ownedKey(u!, publicUrl) !== null,
    );
    if (candidates.length === 0) return;
    const db = getDb();
    for (const url of candidates) {
      const [cover] = await db.select({ id: series.id }).from(series).where(eq(series.coverUrl, url)).limit(1);
      if (cover) continue;
      const [thumb] = await db.select({ id: parts.id }).from(parts).where(eq(parts.thumbnailUrl, url)).limit(1);
      if (thumb) continue;
      await deleteStoredImage(url);
    }
  } catch (error) {
    console.error("releasing images failed", error);
  }
}
