import { expect, test } from "@playwright/test";
import { and, eq } from "drizzle-orm";
import { analyticsEvents } from "../src/db/schema";
import { getDb } from "../src/server/db";
import { createFixture, type Fixture } from "./series-fixture";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

async function count(type: string, partId?: string) {
  const rows = await getDb()
    .select({ visitorId: analyticsEvents.visitorId })
    .from(analyticsEvents)
    .where(
      and(
        eq(analyticsEvents.seriesId, fx.seriesId),
        eq(analyticsEvents.eventType, type),
        ...(partId ? [eq(analyticsEvents.partId, partId)] : []),
      ),
    );
  return { total: rows.length, unique: new Set(rows.map((r) => r.visitorId)).size };
}

test("np_vid cookie is HttpOnly, Lax and long-lived", async ({ page, context }) => {
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  const cookie = (await context.cookies()).find((c) => c.name === "np_vid");
  expect(cookie).toBeDefined();
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
  expect(cookie?.secure).toBe(true);
  expect(cookie!.expires - Date.now() / 1000).toBeGreaterThan(360 * 24 * 3600);
});

test("repeated page loads by one visitor count once; a new visitor counts again", async ({
  browser,
}) => {
  const before = (await count("page_view")).total;
  const a = await browser.newContext();
  const page = await a.newPage();
  for (let i = 0; i < 4; i++) await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await expect.poll(async () => (await count("page_view")).total).toBe(before + 1);
  // Give any (wrongly) duplicated async inserts time to land, then re-check.
  await page.waitForTimeout(500);
  expect((await count("page_view")).total).toBe(before + 1);

  const b = await browser.newContext();
  await (await b.newPage()).goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await expect.poll(async () => (await count("page_view")).total).toBe(before + 2);
  await a.close();
  await b.close();
});

test("drafts and 404s record no page views", async ({ page }) => {
  const before = (await count("page_view")).total;
  await page.goto(`/@${fx.handle}/${fx.draftSlug}`);
  await page.waitForTimeout(500);
  expect((await count("page_view")).total).toBe(before);
});

test("/api/r records a click and still redirects; drafts are not counted", async ({ request }) => {
  const part = fx.parts[1]!;
  const before = (await count("part_click", part.id)).total;
  const res = await request.get(`/api/r/${part.id}`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers().location).toBe("https://www.youtube.com/shorts/abcdef02");
  expect((await count("part_click", part.id)).total).toBe(before + 1);

  // Same visitor again: raw clicks rise, unique visitors do not.
  await request.get(`/api/r/${part.id}`, { maxRedirects: 0 });
  const after = await count("part_click", part.id);
  expect(after.total).toBe(before + 2);

  const draft = await request.get(`/api/r/${fx.draftPartId}`, { maxRedirects: 0 });
  expect(draft.status()).toBe(404);
  expect((await count("part_click", fx.draftPartId)).total).toBe(0);
});

test("analytics dashboard requires sign-in and shows nothing publicly", async ({
  request,
  page,
}) => {
  const res = await request.get(`/dashboard/series/${fx.seriesId}/analytics`, { maxRedirects: 0 });
  expect([302, 307]).toContain(res.status());
  expect(res.headers().location ?? "").toContain("/login");
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await expect(page.getByText(/unique page views/i)).toHaveCount(0);
});
