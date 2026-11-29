/**
 * One-off: copy existing part thumbnails into storage (needs the S3_* variables). Safe to
 * re-run; parts already on our storage are skipped. Run with `pnpm thumbs:cache`.
 */
import { loadEnvConfig } from "@next/env";
import { eq, isNotNull } from "drizzle-orm";

loadEnvConfig(process.cwd());

async function main() {
  const { parts } = await import("../src/db/schema");
  const { getDb, closeDb } = await import("../src/server/db");
  const { cacheThumbnail, storageConfigured } = await import("../src/server/thumb-cache");
  if (!storageConfigured()) throw new Error("Set the S3_* variables first.");
  const db = getDb();
  const rows = await db
    .select({ id: parts.id, url: parts.thumbnailUrl })
    .from(parts)
    .where(isNotNull(parts.thumbnailUrl));
  let moved = 0;
  for (const row of rows) {
    const next = await cacheThumbnail(row.url);
    if (next && next !== row.url) {
      await db.update(parts).set({ thumbnailUrl: next }).where(eq(parts.id, row.id));
      moved++;
    }
  }
  console.log(`Checked ${rows.length} thumbnails, moved ${moved}.`);
  await closeDb();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
