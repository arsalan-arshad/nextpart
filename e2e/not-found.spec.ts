import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 800 } });

test("an unknown link shows the branded not-found page with a way home", async ({ page }) => {
  const res = await page.goto("/@nobody-here/no-such-series");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page isn't here");
  await expect(page.getByRole("link", { name: "NextPart home" }).first()).toHaveAttribute(
    "href",
    "/",
  );
  await page.getByRole("link", { name: "Go to NextPart home" }).click();
  await expect(page).toHaveURL("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
