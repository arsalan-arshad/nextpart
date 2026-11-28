/**
 * Dev-only seed: two dogfood creators with one DRAFT series each.
 * Idempotent. Refuses to run against production. Part URLs are obviously fake
 * placeholders, not real media IDs. Run with `pnpm db:seed`.
 */
import { loadEnvConfig } from "@next/env";
import { and, eq } from "drizzle-orm";
import { parts, series, users } from "../src/db/schema";

loadEnvConfig(process.cwd());

const DEV_CREATORS = [
  {
    email: "pallet.the.robot@seed.invalid",
    handle: "pallet.the.robot",
    name: "Pallet the Robot (dev seed)",
    series: { slug: "dev-seed-series", title: "Dev seed: Pallet the Robot" },
  },
  {
    email: "nanadotsays@seed.invalid",
    handle: "nanadotsays",
    name: "Nana (dev seed)",
    series: { slug: "dev-seed-series", title: "Dev seed: Nana says" },
  },
] as const;

const PLACEHOLDER_PARTS = [
  {
    url: "https://www.instagram.com/reel/SEEDPLACEHOLDER1/",
    platform: "instagram",
    title: "[seed] Placeholder part 1",
  },
  {
    url: "https://www.instagram.com/reel/SEEDPLACEHOLDER2/",
    platform: "instagram",
    title: "[seed] Placeholder part 2",
  },
] as const;

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (process.env.NODE_ENV === "production" || /railway|rlwy\.net/i.test(url)) {
    throw new Error(
      "Refusing to seed: this looks like production. db:seed is for local development only.",
    );
  }
  if (!url) throw new Error("DATABASE_URL is not set (see .env.example).");

  const { getDb, closeDb } = await import("../src/server/db");
  const { generateShortCode } = await import("../src/modules/series");
  const { randomInt } = await import("node:crypto");
  const db = getDb();

  for (const c of DEV_CREATORS) {
    const [user] = await db
      .insert(users)
      .values({ email: c.email, handle: c.handle, name: c.name, emailVerified: new Date() })
      .onConflictDoUpdate({ target: users.email, set: { handle: c.handle, name: c.name } })
      .returning();
    if (!user) throw new Error("user upsert failed");

    let [s] = await db
      .select()
      .from(series)
      .where(and(eq(series.userId, user.id), eq(series.slug, c.series.slug)));
    if (!s) {
      [s] = await db
        .insert(series)
        .values({
          userId: user.id,
          slug: c.series.slug,
          title: c.series.title,
          description: "Local development placeholder. Not a real series.",
          shortCode: generateShortCode({ int: (max) => randomInt(max) }),
        })
        .returning();
    }
    if (!s) throw new Error("series upsert failed");

    for (const [i, p] of PLACEHOLDER_PARTS.entries()) {
      await db
        .insert(parts)
        .values({
          seriesId: s.id,
          position: i + 1,
          platform: p.platform,
          url: p.url,
          title: p.title,
        })
        .onConflictDoNothing({ target: [parts.seriesId, parts.position] });
    }
    console.info(`seeded @${c.handle} (draft series "${c.series.slug}")`);
  }
  await closeDb();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
