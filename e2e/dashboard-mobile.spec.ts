import { expect, test, devices } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { createFixture, type Fixture } from "./series-fixture";

// Same value as playwright.config.ts's webServer env.
const AUTH_SECRET = "e2e-secret-e2e-secret-e2e-secret-1234";
const COOKIE = "authjs.session-token";

// Phone-sized browser for everything in this file.
test.use({ ...devices["Pixel 7"] });

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

test.beforeEach(async ({ context }) => {
  const value = await encode({
    token: { sub: fx.userId, email: "qa@example.invalid" },
    secret: AUTH_SECRET,
    salt: COOKIE,
    maxAge: 3600,
  });
  await context.addCookies([{ name: COOKIE, value, url: "http://localhost:3100" }]);
});

const seriesPath = () => `/dashboard/series/${fx.seriesId}`;

test("no sideways scrolling on a phone", async ({ page }) => {
  for (const path of ["/", "/login", "/dashboard", seriesPath(), `/@${fx.handle}/${fx.publishedSlug}`]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
  }
});

test("deleting a part updates the Parts (N) heading without a reload", async ({ page }) => {
  await page.goto(seriesPath());
  await expect(page.getByRole("heading", { name: "Parts (3)" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete part" }).last().click();
  await expect(page.getByRole("heading", { name: "Parts (2)" })).toBeVisible();
  await expect(page.getByText("Part 3:", { exact: false })).toHaveCount(0);
});

test("a new part can be inserted at slot 1", async ({ page }) => {
  await page.goto(seriesPath());
  await page.getByLabel("Video link").fill("https://www.youtube.com/shorts/zzzzzz01");
  await page.locator("#part-title").fill("Inserted first");
  await page.getByLabel("Where does it go?").selectOption("1");
  await page.getByRole("button", { name: "Add part" }).click();
  await expect(page.getByText("Part added.")).toBeVisible();
  await expect(page.getByText("Part 1: Inserted first")).toBeVisible();
  await expect(page.getByText("Part 2: Part title 1")).toBeVisible();
});

test("resend is disabled with a countdown right after sending", async ({ page, context }) => {
  await context.clearCookies();
  await context.addCookies([
    { name: "np_login_email", value: "qa@example.invalid", url: "http://localhost:3100/login" },
    { name: "np_login_sent_at", value: String(Date.now()), url: "http://localhost:3100/login" },
  ]);
  await page.goto("/login/check");
  const button = page.getByRole("button", { name: /Resend in \d:\d\d/ });
  await expect(button).toBeDisabled();
  const first = await button.textContent();
  await page.waitForTimeout(2200);
  expect(await button.textContent()).not.toBe(first);
});

test("handle form: rules show while typing and the old error goes away", async ({ page }) => {
  await page.goto("/dashboard");
  const input = page.getByLabel("Your handle");
  await input.fill("bad-handle");
  await expect(page.getByText(/Use lowercase letters, numbers, dots and underscores/)).toBeVisible();
  await input.fill("good.handle");
  await expect(page.getByText(/Use lowercase letters, numbers, dots and underscores/)).toHaveCount(0);
});

test("a slow Add part says it is working, then the heading and rows agree", async ({ page }) => {
  await page.goto(seriesPath());
  // Make the server action slow, like a YouTube add that fetches a preview and re-hosts the cover.
  await page.route("**/dashboard/series/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 2500));
    await route.continue();
  });
  const before = await page.locator("ol > li").count();
  await page.getByLabel("Video link").fill("https://www.tiktok.com/@u/video/7000000000000000099");
  await page.locator("#part-title").fill("Slow add");
  await page.getByRole("button", { name: "Add part" }).click();
  // While it runs: a visible, disabled "Adding…" state, and the old count (no half-updated page).
  await expect(page.getByRole("button", { name: "Adding…" })).toBeDisabled({ timeout: 1000 });
  await expect(page.getByRole("status").filter({ hasText: "Adding" })).toBeVisible();
  await expect(page.getByRole("heading", { name: `Parts (${before})` })).toBeVisible();
  // When it finishes the heading and the rows match.
  await expect(page.getByText("Part added.")).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("heading", { name: `Parts (${before + 1})` })).toBeVisible();
  await expect(page.locator("ol > li")).toHaveCount(before + 1);
});

test("a failed handle save shows the rule once, not twice", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByLabel("Your handle").fill("bad-handle");
  await page.getByRole("button", { name: "Change" }).click();
  const rule = page.getByText(/Use lowercase letters, numbers, dots and underscores/);
  await expect(rule.first()).toBeVisible();
  await page.waitForTimeout(500);
  await expect(rule).toHaveCount(1);
  // The typed value stays after the failed save.
  await expect(page.getByLabel("Your handle")).toHaveValue("bad-handle");
});

test("part buttons are at least 44px in both directions on a phone", async ({ page }) => {
  await page.goto(seriesPath());
  const names: (RegExp | { name: string; exact: true })[] = [
    /Move part 1 down/,
    /Move part 2 up/,
    /Move part 2 down/,
    { name: "Save", exact: true },
    /Delete part/,
  ];
  for (const name of names) {
    const options = name instanceof RegExp ? { name } : name;
    const box = await page.getByRole("button", options).first().boundingBox();
    expect(box, String(name)).not.toBeNull();
    expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(44);
  }
});

test("cancelling the delete-series dialog keeps the series", async ({ page }) => {
  await page.goto(seriesPath());
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Delete series" }).click();
  await page.waitForTimeout(500);
  const res = await page.goto(seriesPath());
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("button", { name: "Delete series" })).toBeVisible();
});

test("a bad video link shows our message, not the browser's bubble", async ({ page }) => {
  await page.goto(seriesPath());
  await page.getByLabel("Video link").fill("not a url");
  await page.locator("#part-title").fill("x");
  await page.getByRole("button", { name: "Add part" }).click();
  await expect(page.getByText("That doesn't look like a link.")).toBeVisible();
});
