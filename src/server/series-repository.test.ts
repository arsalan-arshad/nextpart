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

  it("blocks publish without a handle", async () => {
    const repo = await import("./series-repository");
    const u = await newUser();
    const s = await repo.createSeries(u.id, { title: "T", slug: "no-handle" });
    await repo.addPart(u.id, s.id, { url: "https://www.youtube.com/shorts/abcdef09" });
    await expect(repo.publishSeries(u.id, s.id)).rejects.toMatchObject({
      code: "PUBLISH_NEEDS_HANDLE",
    });
  });
});
