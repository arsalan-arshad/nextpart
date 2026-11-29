import { expect, test } from "@playwright/test";
import { signUnsubscribeToken } from "../src/modules/follow";
import { startFollow } from "../src/server/follow-repository";
import { getDb } from "../src/server/db";
import { series } from "../src/db/schema";
import { eq } from "drizzle-orm";
import { createFixture, type Fixture } from "./series-fixture";

// Must match AUTH_SECRET in playwright.config.ts.
const SECRET = "e2e-secret-e2e-secret-e2e-secret-1234";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

// Everything here works without JavaScript: plain forms and GET links.
test.use({ javaScriptEnabled: false });

test("follow form shows the same generic message and never leaks state", async ({ page }) => {
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await page.getByLabel("Email").fill("viewer@example.com");
  await page.getByRole("button", { name: "Follow" }).click();
  await expect(page.getByRole("status")).toContainText("If that address is valid");

  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await page.getByLabel("Email").fill("viewer@example.com");
  await page.getByRole("button", { name: "Follow" }).click();
  await expect(page.getByRole("status")).toContainText("If that address is valid");
});

test("invalid email is rejected", async ({ request }) => {
  const res = await request.post(`/api/series/${fx.handle}/${fx.publishedSlug}/follow`, {
    data: { email: "nope" },
  });
  expect(res.status()).toBe(422);
});

test("confirm and unsubscribe links work as plain GETs; bad tokens get a calm page", async ({
  page,
}) => {
  const [row] = await getDb()
    .select()
    .from(series)
    .where(eq(series.slug, fx.publishedSlug))
    .limit(50);
  const result = await startFollow({
    seriesId: row!.id,
    email: "plain@example.com",
    secret: SECRET,
  });

  await page.goto(`/api/follow/confirm?token=${result.confirmToken}`);
  await expect(page.getByRole("heading")).toHaveText("You're following this series");
  await page.goto(`/api/follow/confirm?token=${result.confirmToken}`); // single use
  await expect(page.getByRole("heading")).toHaveText("Link not valid");

  const unsub = signUnsubscribeToken(result.followId, SECRET);
  await page.goto(`/api/follow/unsubscribe?token=${encodeURIComponent(unsub)}`);
  await expect(page.getByRole("heading")).toHaveText("You've been unsubscribed");
  await page.goto(`/api/follow/unsubscribe?token=bogus`);
  await expect(page.getByRole("heading")).toHaveText("Link not valid");
});

test("outbox endpoint is closed without the cron secret", async ({ request }) => {
  const res = await request.post("/api/internal/send-outbox");
  expect([401, 404]).toContain(res.status());
});
