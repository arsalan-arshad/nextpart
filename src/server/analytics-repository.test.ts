import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

/** Integration tests; skipped unless TEST_DATABASE_URL points at a migrated Postgres. */
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("analytics repository (integration)", () => {
  process.env.DATABASE_URL = url ?? "";
  const userIds: string[] = [];

  afterAll(async () => {
    const { getDb, closeDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const { inArray } = await import("drizzle-orm");
    if (userIds.length) await getDb().delete(users).where(inArray(users.id, userIds));
    await closeDb();
  });

  async function setup(partCount = 3) {
    const repo = await import("./series-repository");
    const { getDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const tag = randomUUID().slice(0, 8);
    const [u] = await getDb()
      .insert(users)
      .values({ email: `${tag}@test.invalid`, handle: `an.${tag}` })
      .returning();
    userIds.push(u!.id);
    const s = await repo.createSeries(u!.id, { title: "A", slug: "an-series" });
    const ps = [];
    for (let i = 1; i <= partCount; i++) {
      ps.push(
        await repo.addPart(u!.id, s.id, { url: `https://www.youtube.com/shorts/vid${i}aaaa` }),
      );
    }
    return { user: u!, series: s, parts: ps };
  }

  it("dedupes page views per visitor per UTC day, atomically", async () => {
    const a = await import("./analytics-repository");
    const { series } = await setup(1);
    const v1 = randomUUID();
    const v2 = randomUUID();
    const noon = new Date("2026-03-05T12:00:00Z");

    // Concurrent requests from the same visitor: exactly one row.
    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        a.recordPageView({ seriesId: series.id, visitorId: v1, now: noon }),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(1);

    // Same day, later: still deduped. Another visitor: counted.
    expect(
      await a.recordPageView({
        seriesId: series.id,
        visitorId: v1,
        now: new Date("2026-03-05T23:59:59Z"),
      }),
    ).toBe(false);
    expect(await a.recordPageView({ seriesId: series.id, visitorId: v2, now: noon })).toBe(true);
    // Next UTC day: counted again.
    expect(
      await a.recordPageView({
        seriesId: series.id,
        visitorId: v1,
        now: new Date("2026-03-06T00:00:01Z"),
      }),
    ).toBe(true);

    const range = { days: 30, from: new Date("2026-03-01T00:00:00Z"), to: new Date("2026-03-10Z") };
    const stats = await a.getSeriesAnalytics(series.id, range);
    expect(stats.uniquePageViews).toBe(2);
    expect(stats.dailyPageViews).toBe(3);
  });

  it("truncates referrers and stores no query string", async () => {
    const a = await import("./analytics-repository");
    const { getDb } = await import("./db");
    const { analyticsEvents } = await import("@/src/db/schema");
    const { eq } = await import("drizzle-orm");
    const { series } = await setup(1);
    await a.recordPageView({
      seriesId: series.id,
      visitorId: randomUUID(),
      referrer: "https://l.instagram.com/out?u=secret#x",
    });
    const [row] = await getDb()
      .select()
      .from(analyticsEvents)
      .where(eq(analyticsEvents.seriesId, series.id));
    expect(row?.referrer).toBe("https://l.instagram.com/out");
  });

  it("computes unique vs total clicks and the funnel over a range", async () => {
    const a = await import("./analytics-repository");
    const { series, parts } = await setup(3);
    const [v1, v2, v3] = [randomUUID(), randomUUID(), randomUUID()];
    const click = (v: string, i: number, now?: Date) =>
      a.recordPartClick({ seriesId: series.id, partId: parts[i]!.id, visitorId: v, now });
    await click(v1, 0);
    await click(v1, 0); // repeat: raw only
    await click(v2, 0);
    await click(v3, 0);
    await click(v1, 1);
    await click(v2, 1);
    await click(v1, 1, new Date(Date.now() - 100 * 24 * 3600 * 1000)); // outside the range
    await a.recordPageView({ seriesId: series.id, visitorId: v1 });
    await a.recordPageView({ seriesId: series.id, visitorId: v2 });
    await a.recordPageView({ seriesId: series.id, visitorId: v3 });
    await a.recordPageView({ seriesId: series.id, visitorId: randomUUID() });

    const stats = await a.getSeriesAnalytics(series.id);
    expect(stats.hasData).toBe(true);
    expect(stats.uniquePageViews).toBe(4);
    expect(stats.uniqueClickers).toBe(3);
    expect(stats.clickThroughRate).toBeCloseTo(0.75);
    expect(stats.funnel.map((s) => [s.position, s.totalClicks, s.uniqueClicks, s.dropOff])).toEqual(
      [
        [1, 4, 3, null],
        [2, 2, 2, expect.closeTo(1 / 3)],
        [3, 0, 0, 1],
      ],
    );
  });

  it("returns an empty, divide-by-zero-safe result with no events", async () => {
    const a = await import("./analytics-repository");
    const { series } = await setup(2);
    const stats = await a.getSeriesAnalytics(series.id);
    expect(stats.hasData).toBe(false);
    expect(stats.clickThroughRate).toBeNull();
    expect(stats.funnel.map((s) => s.dropOff)).toEqual([null, null]);
  });

  it("only returns analytics to the owner (others get null)", async () => {
    const a = await import("./analytics-repository");
    const mine = await setup(1);
    const other = await setup(1);
    expect(await a.getOwnedSeriesAnalytics(other.user.id, mine.series.id)).toBeNull();
    expect(await a.getOwnedSeriesAnalytics(randomUUID(), mine.series.id)).toBeNull();
    expect(await a.getOwnedSeriesAnalytics(mine.user.id, mine.series.id)).not.toBeNull();
  });

  it("breaks down unique visitors by source and place, and keeps a login log", async () => {
    const a = await import("./analytics-repository");
    const { recordLogin, listLogins } = await import("./login-log");
    const { series, user } = await setup(1);
    const v = [randomUUID(), randomUUID(), randomUUID()];
    await a.recordPageView({ seriesId: series.id, visitorId: v[0]!, source: "qr", country: "PK", city: "Lahore" });
    await a.recordPageView({ seriesId: series.id, visitorId: v[1]!, source: "qr", country: "PK", city: "Karachi" });
    await a.recordPageView({ seriesId: series.id, visitorId: v[2]!, source: "instagram", country: "US", city: null });

    const out = await a.getOwnedSeriesAnalytics(user.id, series.id);
    const stats = out!.stats;
    expect(stats.sources.find((r) => r.label === "qr")?.visitors).toBe(2);
    expect(stats.sources.find((r) => r.label === "instagram")?.visitors).toBe(1);
    expect(stats.countries[0]).toMatchObject({ label: "PK", visitors: 2 });
    expect(stats.cities.map((c) => c.label).sort()).toEqual(["Karachi", "Lahore"]);
    expect(stats.cities.every((c) => c.detail === "PK")).toBe(true);

    const site = await a.getSiteAnalytics();
    expect(site.uniqueVisitors).toBeGreaterThanOrEqual(3);
    expect(site.topSeries.some((t) => t.seriesId === series.id && t.visitors === 3)).toBe(true);

    await recordLogin(user.id, new Headers({ "cf-ipcountry": "PK", "cf-ipcity": "Lahore" }));
    await recordLogin(user.id, new Headers({ "x-forwarded-for": "8.8.8.8" }));
    const logins = await listLogins(user.id);
    expect(logins).toHaveLength(2);
    expect(logins.map((l) => l.country).sort()).toEqual(["PK", "US"]);
  });
});
