import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { series, users } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getAccountDetail, listAccounts } from "@/src/server/admin-accounts-repository";
import { applyModeration } from "@/src/server/moderation-repository";
import { getPublicProfile } from "@/src/server/series-repository";

const enabled = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!enabled)("admin accounts (integration)", () => {
  it("lists with counts, searches, and restricts before any report", async () => {
    const db = getDb();
    const tag = randomUUID().slice(0, 8);
    const [u] = await db
      .insert(users)
      .values({ email: `${tag}@test.invalid`, handle: `acc.${tag}`, name: "Acc Test" })
      .returning();
    await db.insert(series).values({
      userId: u!.id,
      slug: "one",
      title: "One",
      shortCode: tag.padEnd(8, "y"),
      isPublished: true,
      publishedAt: new Date(),
    });

    const found = await listAccounts({ q: tag });
    expect(found.total).toBe(1);
    expect(found.rows[0]).toMatchObject({ seriesTotal: 1, seriesPublished: 1, followers: 0 });
    expect((await listAccounts({ q: "100%_no-such-user" })).total).toBe(0);

    await applyModeration({ action: "suspend_user", userId: u!.id });
    expect(await getPublicProfile(u!.handle!)).toBeNull();
    expect((await listAccounts({ q: tag, filter: "suspended" })).total).toBe(1);
    const detail = await getAccountDetail(u!.id);
    expect(detail?.user.suspendedAt).toBeInstanceOf(Date);
    expect(detail?.series[0]?.hiddenAt).toBeInstanceOf(Date);

    await applyModeration({ action: "restore_user", userId: u!.id });
    await applyModeration({ action: "verify_user", userId: u!.id });
    expect((await getPublicProfile(u!.handle!))?.verified).toBe(true);
    await applyModeration({ action: "unverify_user", userId: u!.id });
    expect((await listAccounts({ q: tag, filter: "verified" })).total).toBe(0);
    expect(await getAccountDetail(randomUUID())).toBeNull();
  });
});
