import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("landing explains the product and offers Get started", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("part 2");
  const cta = page.getByRole("link", { name: "Get started" }).first();
  await expect(cta).toHaveAttribute("href", "/login");
  await expect(page.getByText("28 October 2026")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Honest limits" })).toBeVisible();

  const text = (await page.locator("body").innerText()).toLowerCase();
  for (const forbidden of ["official instagram", "partnered with", "unavailable worldwide"]) {
    expect(text).not.toContain(forbidden);
  }
  // No horizontal scroll at 390px.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("footer links to privacy, terms and GitHub; legal pages match shipped behaviour", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", /github\.com/);
  await footer.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  for (const phrase of ["np_vid", "local storage", "unsubscribe", "never sell"]) {
    await expect(page.locator("article")).toContainText(phrase, { ignoreCase: true });
  }
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Terms" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Terms");
  await expect(page.locator("article")).toContainText("not affiliated with");
});

test("robots.txt and sitemap.xml", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /dashboard");
  expect(robots).toContain("Sitemap:");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/privacy", "/terms"]) expect(sitemap).toContain(path);
});
