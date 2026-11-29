import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

/** Integration tests; skipped unless TEST_DATABASE_URL points at a migrated Postgres. */
const url = process.env.TEST_DATABASE_URL;

const removed: string[] = [];
vi.mock("./thumb-cache", async (orig) => {
  const real = await orig<typeof import("./thumb-cache")>();
  return {
    ...real,
    deleteStoredImage: async (u: string | null) => {
      if (u) removed.push(u);
      return true;
    },
  };
});

describe.skipIf(!url)("image uploads (integration)", () => {
  process.env.DATABASE_URL = url ?? "";
  process.env.S3_PUBLIC_URL = "https://img.example.test";
  const userIds: string[] = [];
  const key = () => `thumbs/${randomUUID().replace(/-/g, "").padEnd(40, "a").slice(0, 40)}.webp`;
  const link = (k: string) => `https://img.example.test/${k}`;

  afterAll(async () => {
    const { getDb, closeDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const { inArray } = await import("drizzle-orm");
    if (userIds.length) await getDb().delete(users).where(inArray(users.id, userIds));
    await closeDb();
  });

  async function user() {
    const { getDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const tag = randomUUID().slice(0, 8);
    const [u] = await getDb().insert(users).values({ email: `${tag}@test.invalid` }).returning();
    userIds.push(u!.id);
    return u!;
  }

  it("deletes a replaced, unsaved upload, but only the uploader's own", async () => {
    const m = await import("./image-uploads");
    const a = await user();
    const b = await user();
    const first = link(key());
    const second = link(key());
    await m.trackUpload(a.id, first);
    await m.trackUpload(a.id, second);

    expect(await m.discardReplacedUpload(b.id, first, second)).toBe(false); // someone else's
    expect(await m.discardReplacedUpload(a.id, link(key()), second)).toBe(false); // never uploaded
    expect(await m.discardReplacedUpload(a.id, "https://evil.test/x.webp", second)).toBe(false);
    expect(await m.discardReplacedUpload(a.id, second, second)).toBe(false); // same image
    expect(removed).toEqual([]);

    expect(await m.discardReplacedUpload(a.id, first, second)).toBe(true);
    expect(removed).toEqual([first]);
  });

  it("sweeps old unsaved uploads, and keeps ones that are in use", async () => {
    const m = await import("./image-uploads");
    const { getDb } = await import("./db");
    const { imageUploads, series, parts } = await import("@/src/db/schema");
    const { sql } = await import("drizzle-orm");
    const u = await user();
    const orphan = link(key());
    const used = link(key());
    const fresh = link(key());
    await m.trackUpload(u.id, orphan);
    await m.trackUpload(u.id, used);
    await m.trackUpload(u.id, fresh);
    const [s] = await getDb()
      .insert(series)
      .values({ userId: u.id, title: "S", slug: "sweep-test", shortCode: randomUUID().slice(0, 8) })
      .returning();
    await getDb().insert(parts).values({ seriesId: s!.id, position: 1, platform: "youtube", url: "https://youtu.be/x", thumbnailUrl: used });
    await getDb()
      .update(imageUploads)
      .set({ uploadedAt: sql`now() - interval '2 days'` })
      .where(sql`${imageUploads.key} in (${orphan.split("/").slice(3).join("/")}, ${used.split("/").slice(3).join("/")})`);

    removed.length = 0;
    await m.sweepOrphanUploads(24);
    expect(removed).toContain(orphan);
    expect(removed).not.toContain(used);
    expect(removed).not.toContain(fresh);
  });
});
