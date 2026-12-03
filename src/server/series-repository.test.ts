import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

/**
 * Integration tests against a real Postgres. Skipped unless TEST_DATABASE_URL is set
 * (the database must already be migrated). Example:
 *   TEST_DATABASE_URL=postgres://postgres@localhost:5544/nextpart_test pnpm test
 */
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("series repository (integration)", () => {
  process.env.DATABASE_URL = url ?? "";
  const ids: string[] = [];

  afterAll(async () => {
    const { getDb, closeDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const { inArray } = await import("drizzle-orm");
    if (ids.length) await getDb().delete(users).where(inArray(users.id, ids));
    await closeDb();
  });

  async function newUser(handle?: string) {
    const { getDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const [u] = await getDb()
      .insert(users)
      .values({ email: `${randomUUID()}@test.invalid`, handle: handle ?? null })
      .returning();
    ids.push(u!.id);
    return u!;
  }

  it("enforces handle rules and uniqueness", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const a = await newUser();
    const b = await newUser();
    expect(await repo.setHandle(a.id, `Test.${tag}`)).toBe(`test.${tag}`);
    await expect(repo.setHandle(b.id, `test.${tag}`)).rejects.toMatchObject({
      code: "HANDLE_TAKEN",
    });
    await expect(repo.setHandle(b.id, "admin")).rejects.toMatchObject({ code: "HANDLE_RESERVED" });
    expect(await repo.setHandle(a.id, `moved.${tag}`)).toBe(`moved.${tag}`);
  });

  it("creates series, orders parts, repacks on delete, and guards publish", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`own.${tag}`);
    const other = await newUser(`oth.${tag}`);

    const s = await repo.createSeries(u.id, { title: "T", slug: "my-series" });
    expect(s.shortCode).toMatch(/^[a-z2-9]{8}$/);
    await expect(repo.createSeries(u.id, { title: "T", slug: "my-series" })).rejects.toMatchObject({
      code: "SLUG_TAKEN",
    });

    await expect(repo.publishSeries(u.id, s.id)).rejects.toMatchObject({
      code: "PUBLISH_NEEDS_PART",
    });
    await expect(repo.addPart(u.id, s.id, { url: "https://example.com/x" })).rejects.toMatchObject({
      code: "PART_URL_HOST_NOT_ALLOWED",
    });
    await expect(
      repo.addPart(other.id, s.id, { url: "https://www.youtube.com/shorts/abcdef12" }),
    ).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });

    const p1 = await repo.addPart(u.id, s.id, {
      url: "https://www.youtube.com/shorts/abcdef01?si=x",
    });
    const p2 = await repo.addPart(u.id, s.id, { url: "https://www.youtube.com/shorts/abcdef02" });
    const p3 = await repo.addPart(u.id, s.id, { url: "https://www.youtube.com/shorts/abcdef03" });
    expect([p1.position, p2.position, p3.position]).toEqual([1, 2, 3]);

    const reordered = await repo.reorderParts(u.id, s.id, [p3.id, p1.id, p2.id]);
    expect(reordered.map((p) => p.id)).toEqual([p3.id, p1.id, p2.id]);
    await expect(repo.reorderParts(other.id, s.id, [p1.id])).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });

    await repo.deletePart(u.id, p3.id);
    expect((await repo.listParts(s.id)).map((p) => [p.id, p.position])).toEqual([
      [p1.id, 1],
      [p2.id, 2],
    ]);

    expect(await repo.getPublishedSeries(`own.${tag}`, "my-series")).toBeNull();
    expect(await repo.resolveShortCode(s.shortCode)).toBeNull();
    await repo.publishSeries(u.id, s.id);
    expect((await repo.getPublishedSeries(`own.${tag}`, "my-series"))?.parts).toHaveLength(2);
    expect(await repo.resolveShortCode(s.shortCode)).toEqual({
      handle: `own.${tag}`,
      slug: "my-series",
    });
    await repo.unpublishSeries(u.id, s.id);
    expect(await repo.getPublishedSeries(`own.${tag}`, "my-series")).toBeNull();
    expect(await repo.resolveShortCode(s.shortCode)).toBeNull();
  });

  it("repacks positions on delete even when rows are stored highest-position first", async () => {
    const repo = await import("./series-repository");
    const { getDb } = await import("./db");
    const { parts } = await import("@/src/db/schema");
    const { eq, sql } = await import("drizzle-orm");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`del.${tag}`);
    const s = await repo.createSeries(u.id, { title: "D", slug: "del-series" });
    const yt = (n: number) => ({ url: `https://www.youtube.com/shorts/abcde${String(n).padStart(3, "0")}` });
    const made = [];
    for (let i = 1; i <= 6; i++) made.push(await repo.addPart(u.id, s.id, yt(i)));
    // Rewrite the rows from the last to the first so a table scan meets the highest position first,
    // as happens in production after inserts and reorders.
    for (const p of [...made].reverse()) {
      await getDb().update(parts).set({ title: sql`${parts.title} || ''` }).where(eq(parts.id, p.id));
    }
    await repo.deletePart(u.id, made[0]!.id);
    const after = await repo.listParts(s.id);
    expect(after.map((p) => p.id)).toEqual(made.slice(1).map((p) => p.id));
    expect(after.map((p) => p.position)).toEqual([1, 2, 3, 4, 5]);
  });

  it("inserts a part at a slot and moves later parts down", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`ins.${tag}`);
    const s = await repo.createSeries(u.id, { title: "T", slug: "ins-series" });
    const yt = (n: number) => ({ url: `https://www.youtube.com/shorts/abcdef0${n}`, title: `P${n}` });
    await repo.addPart(u.id, s.id, yt(1));
    await repo.addPart(u.id, s.id, yt(2));
    await repo.addPart(u.id, s.id, yt(3));

    const mid = await repo.addPart(u.id, s.id, { ...yt(4), position: 2 });
    expect(mid.position).toBe(2);
    const first = await repo.addPart(u.id, s.id, { ...yt(5), position: 1 });
    expect(first.position).toBe(1);
    // Past the end, or nonsense, means the end.
    const end = await repo.addPart(u.id, s.id, { ...yt(6), position: 99 });
    expect(end.position).toBe(6);
    const low = await repo.addPart(u.id, s.id, { ...yt(7), position: -4 });
    expect(low.position).toBe(1);

    const list = await repo.listParts(s.id);
    expect(list.map((p) => p.position)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(list.map((p) => p.title)).toEqual(["P7", "P5", "P1", "P4", "P2", "P3", "P6"]);
  });

  it("refuses a link that is already a part, unless told to add it anyway", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`dup.${tag}`);
    const s = await repo.createSeries(u.id, { title: "Dup", slug: "dup-series" });
    const other = await repo.createSeries(u.id, { title: "Other", slug: "dup-other" });
    const link = "https://www.youtube.com/shorts/abcdef61";
    await repo.addPart(u.id, s.id, { url: link, title: "One" });

    // Tracking parameters do not make it a different video.
    await expect(repo.addPart(u.id, s.id, { url: `${link}?si=abc` })).rejects.toMatchObject({
      code: "PART_DUPLICATE",
      message: "This link is already part 1 of this series.",
    });
    expect(await repo.listParts(s.id)).toHaveLength(1);

    // The same video in another series is fine, and so is adding it anyway.
    await repo.addPart(u.id, other.id, { url: link });
    const again = await repo.addPart(u.id, s.id, { url: link, allowDuplicate: true });
    expect(again.position).toBe(2);
  });

  it("blocks publish without a handle", async () => {
    const repo = await import("./series-repository");
    const u = await newUser();
    const s = await repo.createSeries(u.id, { title: "T", slug: "no-handle" });
    await repo.addPart(u.id, s.id, { url: "https://www.youtube.com/shorts/abcdef09" });
    await expect(repo.publishSeries(u.id, s.id)).rejects.toMatchObject({
      code: "PUBLISH_NEEDS_HANDLE",
    });
  });

  it("never lets another creator read or mutate a series or its parts", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const owner = await newUser(`ow.${tag}`);
    const intruder = await newUser(`in.${tag}`);
    const s = await repo.createSeries(owner.id, { title: "Mine", slug: "mine" });
    const part = await repo.addPart(owner.id, s.id, {
      url: "https://www.youtube.com/shorts/abcdef77",
    });

    expect(await repo.getOwnedSeries(intruder.id, s.id)).toBeNull();
    expect(await repo.listOwnedSeries(intruder.id)).toEqual([]);
    await expect(repo.updateSeries(intruder.id, s.id, { title: "Hacked" })).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });
    await expect(repo.updatePart(intruder.id, part.id, { title: "Hacked" })).rejects.toMatchObject({
      code: "PART_NOT_FOUND",
    });
    await expect(repo.deletePart(intruder.id, part.id)).rejects.toMatchObject({
      code: "PART_NOT_FOUND",
    });
    await expect(repo.publishSeries(intruder.id, s.id)).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });
    await expect(repo.unpublishSeries(intruder.id, s.id)).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });
    await expect(repo.deleteSeries(intruder.id, s.id)).rejects.toMatchObject({
      code: "SERIES_NOT_FOUND",
    });

    const intact = await repo.getOwnedSeries(owner.id, s.id);
    expect(intact?.title).toBe("Mine");
    expect(await repo.listParts(s.id)).toHaveLength(1);
  });

  it("freezes the slug after first publish and keeps it unique per creator", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`sl.${tag}`);
    const a = await repo.createSeries(u.id, { title: "A", slug: "aaa" });
    await repo.createSeries(u.id, { title: "B", slug: "bbb" });
    await expect(repo.updateSeries(u.id, a.id, { slug: "bbb" })).rejects.toMatchObject({
      code: "SLUG_TAKEN",
    });
    expect((await repo.updateSeries(u.id, a.id, { slug: "ccc" })).slug).toBe("ccc");
    await repo.addPart(u.id, a.id, { url: "https://www.youtube.com/shorts/abcdef55" });
    await repo.publishSeries(u.id, a.id);
    await expect(repo.updateSeries(u.id, a.id, { slug: "ddd" })).rejects.toMatchObject({
      code: "SLUG_INVALID",
    });
  });

  it("public reads expose published series only", async () => {
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const u = await newUser(`pub.${tag}`);
    const live = await repo.createSeries(u.id, { title: "Live", slug: "live-one" });
    const draft = await repo.createSeries(u.id, { title: "Draft", slug: "draft-one" });
    const lp = await repo.addPart(u.id, live.id, {
      url: "https://www.youtube.com/shorts/abcdef31",
    });
    const dp = await repo.addPart(u.id, draft.id, {
      url: "https://www.youtube.com/shorts/abcdef32",
    });
    await repo.publishSeries(u.id, live.id);

    const profile = await repo.getPublicProfile(`PUB.${tag}`);
    expect(profile?.series.map((s) => s.slug)).toEqual(["live-one"]);
    expect(profile?.series[0]?.partCount).toBe(1);
    expect(await repo.getPublicProfile(`missing.${tag}`)).toBeNull();
    expect((await repo.getPartRedirect(lp.id))?.url).toBe(
      "https://www.youtube.com/shorts/abcdef31",
    );
    expect(await repo.getPartRedirect(dp.id)).toBeNull();
  });
});
