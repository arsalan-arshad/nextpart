import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { reports } from "../src/db/schema";
import { getDb } from "../src/server/db";
import { createFixture, type Fixture } from "./series-fixture";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await getDb().delete(reports).where(eq(reports.seriesId, fx.seriesId));
  await fx.cleanup();
});

test.use({ javaScriptEnabled: false });

test("a visitor can report a series without an account", async ({ page }) => {
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await page.getByRole("link", { name: "Report" }).click();
  await expect(page.getByRole("heading", { name: /Report a series/ })).toBeVisible();
  await page.getByLabel(/Adult or sexual content/).check();
  await page.getByLabel("Details (optional)").fill("e2e test report");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("heading", { name: /report received/i })).toBeVisible();

  const rows = await getDb().select().from(reports).where(eq(reports.seriesId, fx.seriesId));
  expect(rows).toHaveLength(1);
  expect(rows[0]?.reason).toBe("adult_sexual");
  expect(rows[0]?.status).toBe("open");
});

test("report page 404s for an unknown target; admin is hidden when not configured", async ({
  page,
}) => {
  expect((await page.goto("/report?handle=nobody.here"))?.status()).toBe(404);
  expect((await page.goto("/admin"))?.status()).toBe(404);
});
