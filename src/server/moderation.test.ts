import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parts, series, users } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import {
  getPartRedirect,
  getPublicProfile,
  getPublishedSeries,
  resolveShortCode,
} from "@/src/server/series-repository";
import {
  applyModeration,
  createReport,
  findReportTarget,
  listReports,
} from "@/src/server/moderation-repository";

const enabled = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!enabled)("moderation (integration)", () => {
  async function fixture() {
    const db = getDb();
    const tag = randomUUID().slice(0, 8);
    const [u] = await db
      .insert(users)
      .values({ email: `${tag}@test.invalid`, handle: `mod.${tag}` })
      .returning();
    const [s] = await db
      .insert(series)
      .values({
        userId: u!.id,
        slug: "demo",
        title: "Demo",
        shortCode: tag.padEnd(8, "x"),
        isPublished: true,
        publishedAt: new Date(),
      })
      .returning();
    const [p] = await db
      .insert(parts)
      .values({ seriesId: s!.id, position: 1, platform: "youtube", url: "https://youtu.be/abc" })
      .returning();
    return { db, u: u!, s: s!, p: p!, handle: u!.handle! };
  }

  it("hides a reported series everywhere public, and restores it", async () => {
    const { u, s, p, handle } = await fixture();
    const target = await findReportTarget(handle, "demo");
    expect(target?.targetType).toBe("series");
    const reportId = await createReport({
      targetType: "series",
      targetId: s.id,
      reason: "adult_sexual",
      note: null,
      contact: null,
    });
    expect((await listReports("open")).some((r) => r.id === reportId)).toBe(true);

    await applyModeration({ action: "hide_series", reportId, seriesId: s.id });
    expect(await getPublishedSeries(handle, "demo")).toBeNull();
    expect(await resolveShortCode(s.shortCode)).toBeNull();
    expect(await getPartRedirect(p.id)).toBeNull();
    expect((await getPublicProfile(handle))?.series).toHaveLength(0);
    expect((await listReports("open")).some((r) => r.id === reportId)).toBe(false);

    await applyModeration({ action: "restore_series", seriesId: s.id });
    expect(await getPublishedSeries(handle, "demo")).not.toBeNull();
    expect(u.id).toBeTruthy();
  });

  it("suspending a user 404s their profile and series", async () => {
    const { u, handle } = await fixture();
    await applyModeration({ action: "suspend_user", userId: u.id });
    expect(await getPublicProfile(handle)).toBeNull();
    expect(await getPublishedSeries(handle, "demo")).toBeNull();
    await applyModeration({ action: "restore_user", userId: u.id });
    expect(await getPublicProfile(handle)).not.toBeNull();
  });
});
