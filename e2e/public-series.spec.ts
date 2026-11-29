import { expect, test } from "@playwright/test";
import { createFixture, type Fixture } from "./series-fixture";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

test.use({ viewport: { width: 390, height: 844 } });

test("published series lists parts in order", async ({ page }) => {
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E Published");
  const titles = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(titles).toEqual(["Part title 1", "Part title 2", "Part title 3"]);
  await expect(page.getByTestId("watch-1")).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByTestId("continue")).toHaveCount(0);
});

test("unpublished, unknown slug and unknown handle all 404", async ({ page }) => {
  for (const path of [
    `/@${fx.handle}/${fx.draftSlug}`,
    `/@${fx.handle}/nope-nope`,
    `/@nobody.${fx.handle}/x-y-z`,
  ]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    await expect(page.getByText("Secret")).toHaveCount(0);
  }
});

test("profile index lists only published series", async ({ page }) => {
  await page.goto(`/@${fx.handle}`);
  await expect(page.getByText("E2E Published")).toBeVisible();
  await expect(page.getByText("E2E Draft")).toHaveCount(0);
  expect((await page.goto("/@nobody.nobody.nobody"))?.status()).toBe(404);
});

test("short link redirects to the series; draft and unknown codes 404", async ({ request }) => {
  const res = await request.get(`/s/${fx.shortCode}`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers().location).toContain(`/@${fx.handle}/${fx.publishedSlug}`);
  expect((await request.get(`/s/${fx.draftShortCode}`, { maxRedirects: 0 })).status()).toBe(404);
  expect((await request.get("/s/zzzzzzzz", { maxRedirects: 0 })).status()).toBe(404);
});

test("watch redirect goes to the official URL; unknown part 404s", async ({ request }) => {
  const res = await request.get(`/api/r/${fx.parts[0]!.id}`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers().location).toBe("https://www.youtube.com/shorts/abcdef01");
  expect((await request.get(`/api/r/${crypto.randomUUID()}`, { maxRedirects: 0 })).status()).toBe(
    404,
  );
});

test("progress: continue banner appears after a watch click", async ({ page, context }) => {
  // Keep the test offline: stand in for the redirect to YouTube.
  await context.route("**/api/r/**", (route) => route.fulfill({ status: 200, body: "ok" }));
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  await page.getByTestId("watch-2").click();
  await page.reload();
  await expect(page.getByTestId("continue")).toContainText("Continue from part 2");
  await page.getByTestId("continue").click();
  await expect(page).toHaveURL(/#part-2$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("list and outbound links still work", async ({ page }) => {
    await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3);
    await expect(page.getByTestId("watch-3")).toHaveAttribute("href", `/api/r/${fx.parts[2]!.id}`);
  });
});
