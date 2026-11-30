import { expect, test, devices } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { listPendingVerifications, resolveVerification } from "../src/server/verification-repository";
import { createFixture, type Fixture } from "./series-fixture";

const AUTH_SECRET = "e2e-secret-e2e-secret-e2e-secret-1234";
const COOKIE = "authjs.session-token";

test.use({ ...devices["Pixel 7"] });

let fx: Fixture;
test.beforeAll(async () => {
  fx = await createFixture();
});
test.afterAll(async () => {
  await fx.cleanup();
});

test("a creator requests verification, sees the bio code, and gets the badge once approved", async ({
  page,
  context,
}) => {
  const value = await encode({
    token: { sub: fx.userId, email: "ver@example.invalid" },
    secret: AUTH_SECRET,
    salt: COOKIE,
    maxAge: 3600,
  });
  await context.addCookies([{ name: COOKIE, value, url: "http://localhost:3100" }]);

  await page.goto("/dashboard");
  await page.getByLabel("Link to your profile").fill("https://www.instagram.com/e2e.verify/");
  await page.getByRole("button", { name: "Request" }).click();
  // The page now shows the code to put in the bio, and a way to cancel.
  const code = page.locator("p.font-mono");
  await expect(code).toBeVisible();
  const bioCode = (await code.textContent())?.trim() ?? "";
  expect(bioCode.length).toBeGreaterThan(3);
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeVisible();

  // Cancel, then ask again: a fresh request, still just one pending.
  await page.getByRole("button", { name: "Cancel request" }).click();
  await expect(page.getByLabel("Link to your profile")).toBeVisible();
  // The old "Request sent." result must not linger on the fresh form.
  await expect(page.getByText("Request sent.")).toHaveCount(0);
  await page.getByLabel("Link to your profile").fill("https://www.instagram.com/e2e.verify/");
  await page.getByRole("button", { name: "Request" }).click();
  await expect(code).toBeVisible();

  // The admin queue holds exactly this request, with the same code.
  const currentCode = (await code.textContent())?.trim();
  const mine = (await listPendingVerifications()).filter((r) => r.code === currentCode);
  expect(mine).toHaveLength(1);
  await resolveVerification(mine[0]!.id, true);

  await page.goto("/dashboard");
  await expect(page.getByText("Viewers see a Verified badge next to")).toBeVisible();
  await page.goto(`/@${fx.handle}`);
  await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();
});
