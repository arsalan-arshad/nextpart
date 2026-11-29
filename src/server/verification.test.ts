import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { users } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getPublicProfile } from "@/src/server/series-repository";
import {
  cancelVerificationRequest,
  createVerificationRequest,
  getVerificationState,
  listPendingVerifications,
  resolveVerification,
} from "@/src/server/verification-repository";

const enabled = Boolean(process.env.TEST_DATABASE_URL);

describe.skipIf(!enabled)("verification (integration)", () => {
  async function user() {
    const tag = randomUUID().slice(0, 8);
    const [u] = await getDb()
      .insert(users)
      .values({ email: `${tag}@test.invalid`, handle: `ver.${tag}` })
      .returning();
    return u!;
  }
  const req = (userId: string, code = "nextpart-abc234") => ({
    userId,
    platform: "instagram",
    profileUrl: "https://www.instagram.com/x/",
    code,
  });

  it("allows one pending request, approves it, and shows on the profile", async () => {
    const u = await user();
    await createVerificationRequest(req(u.id));
    await expect(createVerificationRequest(req(u.id, "nextpart-zzz999"))).rejects.toThrow();

    const state = await getVerificationState(u.id);
    expect(state.pending?.code).toBe("nextpart-abc234");
    expect(state.verifiedAt).toBeNull();

    const pending = (await listPendingVerifications()).find((p) => p.handle === u.handle);
    expect(pending).toBeTruthy();
    await resolveVerification(pending!.id, true);

    expect((await getVerificationState(u.id)).verifiedAt).toBeInstanceOf(Date);
    expect((await getPublicProfile(u.handle!))?.verified).toBe(true);
  });

  it("rejects and cancels without verifying", async () => {
    const u = await user();
    await createVerificationRequest(req(u.id));
    const pending = (await listPendingVerifications()).find((p) => p.handle === u.handle);
    await resolveVerification(pending!.id, false);
    const state = await getVerificationState(u.id);
    expect(state.verifiedAt).toBeNull();
    expect(state.lastRejected).toBe(true);

    await createVerificationRequest(req(u.id));
    await cancelVerificationRequest(u.id);
    expect((await getVerificationState(u.id)).pending).toBeNull();
  });
});
