import { expect, test } from "@playwright/test";
import { createFixture, type Fixture } from "./series-fixture";

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

test("sitemap lists published series and static pages, never drafts", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain(`/@${fx.handle}/${fx.publishedSlug}`);
  expect(xml).toContain(`/@${fx.handle}</loc>`);
  expect(xml).not.toContain(`/${fx.draftSlug}`);
  expect(xml).toContain("/faq");
  expect(xml).toContain("/how-it-works");
});

test("robots allows AI crawlers on public pages and blocks private areas", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("GPTBot");
  expect(txt).toContain("ClaudeBot");
  expect(txt).toContain("Disallow: /admin");
  expect(txt).toContain("Sitemap:");
});

test("llms.txt describes the product", async ({ request }) => {
  const res = await request.get("/llms.txt");
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain("not affiliated with Instagram");
});

test("structured data is present and valid JSON on landing, series, faq", async ({ page }) => {
  for (const path of ["/", `/@${fx.handle}/${fx.publishedSlug}`, "/faq", "/how-it-works"]) {
    await page.goto(path);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(blocks.length, path).toBeGreaterThan(0);
    for (const b of blocks) expect(() => JSON.parse(b)).not.toThrow();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  }
  await page.goto(`/@${fx.handle}/${fx.publishedSlug}`);
  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}",
  );
  const list = ld["@graph"][0].mainEntity.itemListElement;
  expect(list).toHaveLength(3);
  expect(list[0].position).toBe(1);
});
