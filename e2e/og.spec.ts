import { expect, test } from "@playwright/test";
import { createFixture, type Fixture } from "./series-fixture";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

test("share cards render as PNG; drafts and unknown handles 404", async ({ request, page }) => {
  for (const path of [
    `/og/series/${fx.handle}/${fx.publishedSlug}`,
    `/og/profile/${fx.handle}`,
    "/og/default",
  ]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get(`/og/series/${fx.handle}/${fx.draftSlug}`)).status()).toBe(404);
  expect((await request.get("/og/profile/nobody.here")).status()).toBe(404);

  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    new RegExp(`/og/series/${fx.handle.replace(".", "\\.")}/${fx.publishedSlug}\\?v=`),
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
});
