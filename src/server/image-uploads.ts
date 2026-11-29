import { and, eq, lt, sql } from "drizzle-orm";
import { imageUploads } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getEnv } from "@/src/server/env";
import { ownedKey } from "@/src/server/thumb-cache";
import { releaseImages } from "@/src/server/thumb-cleanup";

type Db = ReturnType<typeof getDb>;

/** Remember that this user uploaded this stored file (so a later replace or sweep may remove it). */
export async function trackUpload(userId: string, url: string, db: Db = getDb()): Promise<void> {
  const key = ownedKey(url, getEnv().S3_PUBLIC_URL);
  if (!key) return;
  await db
    .insert(imageUploads)
    .values({ key, userId })
    .onConflictDoUpdate({ target: imageUploads.key, set: { userId, uploadedAt: sql`now()` } });
}

/**
 * The creator replaced an upload before saving it. Delete the old file when this user uploaded it
 * and nothing saved still uses it. Best effort; never throws.
 */
export async function discardReplacedUpload(
  userId: string,
  oldUrl: string | null,
  newUrl: string,
  db: Db = getDb(),
): Promise<boolean> {
  try {
    const key = ownedKey(oldUrl, getEnv().S3_PUBLIC_URL);
    if (!oldUrl || !key || oldUrl === newUrl) return false;
    const [row] = await db
      .select({ key: imageUploads.key })
      .from(imageUploads)
      .where(and(eq(imageUploads.key, key), eq(imageUploads.userId, userId)))
      .limit(1);
    if (!row) return false; // not this user's upload: never delete it
    await releaseImages([oldUrl]);
    await db.delete(imageUploads).where(eq(imageUploads.key, key));
    return true;
  } catch (error) {
    console.error("discarding replaced upload failed", error);
    return false;
  }
}

/**
 * Delete uploads nobody saved. Rows older than `olderThanHours` are checked: the file is removed
 * from storage unless a series cover or part thumbnail uses it, and the row is dropped either way.
 */
export async function sweepOrphanUploads(
  olderThanHours = 24,
  limit = 200,
  db: Db = getDb(),
): Promise<number> {
  const base = getEnv().S3_PUBLIC_URL?.replace(/\/+$/, "");
  if (!base) return 0;
  const cutoff = new Date(Date.now() - olderThanHours * 3_600_000);
  const rows = await db
    .select({ key: imageUploads.key })
    .from(imageUploads)
    .where(lt(imageUploads.uploadedAt, cutoff))
    .limit(limit);
  for (const { key } of rows) {
    await releaseImages([`${base}/${key}`]);
    await db.delete(imageUploads).where(eq(imageUploads.key, key));
  }
  return rows.length;
}
