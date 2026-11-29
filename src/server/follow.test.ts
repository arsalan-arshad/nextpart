import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import type { MailMessage, Mailer } from "./mailer";

/** Integration tests (real Postgres, fake Mailer). Skipped unless TEST_DATABASE_URL is set. */
const url = process.env.TEST_DATABASE_URL;

class FakeMailer implements Mailer {
  sent: MailMessage[] = [];
  fail = false;
  async send(message: MailMessage) {
    if (this.fail) throw new Error("boom");
    this.sent.push(message);
  }
}

/** Same module, but requestFollow also runs the deferred mail delivery and returns a plain result. */
async function followModule() {
  const m = await import("./follow-service");
  return {
    ...m,
    requestFollow: async (...args: Parameters<typeof m.requestFollow>) => {
      const r = await m.requestFollow(...args);
      if (!r.ok) return r;
      await r.deliver();
      return { ok: true as const };
    },
  };
}

const tokenFrom = (m: MailMessage | undefined, path: string) =>
  decodeURIComponent(
    new URL(
      m?.text.match(new RegExp(`https?://\\S+${path}\\S*`))?.[0] ?? "http://x",
    ).searchParams.get("token") ?? "",
  );

describe.skipIf(!url)("follow + outbox (integration)", () => {
  process.env.DATABASE_URL = url ?? "";
  process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
  const ids: string[] = [];
  const secret = "test-secret";

  afterAll(async () => {
    const { getDb, closeDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const { inArray } = await import("drizzle-orm");
    if (ids.length) await getDb().delete(users).where(inArray(users.id, ids));
    await closeDb();
  });

  async function publishedSeries() {
    const { getDb } = await import("./db");
    const { users } = await import("@/src/db/schema");
    const repo = await import("./series-repository");
    const tag = randomUUID().slice(0, 8);
    const [u] = await getDb()
      .insert(users)
      .values({ email: `${tag}@t.invalid` })
      .returning();
    ids.push(u!.id);
    const handle = await repo.setHandle(u!.id, `f.${tag}`);
    const s = await repo.createSeries(u!.id, { title: "Followed", slug: "followed" });
    await repo.addPart(u!.id, s.id, {
      url: "https://www.youtube.com/shorts/abcdef41",
      title: "One",
    });
    await repo.publishSeries(u!.id, s.id);
    return { userId: u!.id, seriesId: s.id, handle, repo };
  }

  it("double opt-in: pending gets nothing, confirmed gets new-part mail, unsubscribed stops", async () => {
    const { requestFollow, processOutbox } = await followModule();
    const { confirmFollow, unsubscribeFollow } = await import("./follow-repository");
    const { userId, seriesId, handle, repo } = await publishedSeries();
    const mailer = new FakeMailer();
    const email = `${randomUUID().slice(0, 6)}@Example.com`;

    expect(await requestFollow({ handle, slug: "followed", email }, { mailer, secret })).toEqual({
      ok: true,
    });
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.to).toBe(email.toLowerCase());
    expect(mailer.sent[0]?.text).toContain("Unsubscribe:");

    // Pending: a new part queues nothing.
    await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef42",
      title: "Two",
    });
    expect((await processOutbox({ mailer, secret })).sent).toBe(0);

    // Confirm (single use).
    const confirmToken = tokenFrom(mailer.sent[0], "/api/follow/confirm");
    expect(await confirmFollow("garbage")).toBe(false);
    expect(await confirmFollow(confirmToken)).toBe(true);
    expect(await confirmFollow(confirmToken)).toBe(false);

    // Re-submitting a confirmed email is silent and identical from the outside.
    expect(await requestFollow({ handle, slug: "followed", email }, { mailer, secret })).toEqual({
      ok: true,
    });
    expect(mailer.sent).toHaveLength(1);

    // Confirmed: new part queues mail; edits and reorders don't.
    const p3 = await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef43",
      title: "Three",
    });
    await repo.updatePart(userId, p3.id, { title: "Three!" });
    const order = (await repo.listParts(seriesId)).map((p) => p.id).reverse();
    await repo.reorderParts(userId, seriesId, order);
    const run = await processOutbox({ mailer, secret });
    expect(run).toEqual({ sent: 1, skipped: 0, failed: 0 });
    const mail = mailer.sent[1];
    expect(mail?.subject).toContain("New part");
    expect(mail?.headers?.["List-Unsubscribe"]).toBeTruthy();
    expect((await processOutbox({ mailer, secret })).sent).toBe(0); // not sent twice

    // Unsubscribe works from the mail's link, is idempotent, and stops future mail.
    const unsub = tokenFrom(mail, "/api/follow/unsubscribe");
    expect(await unsubscribeFollow("nope", secret)).toBe(false);
    expect(await unsubscribeFollow(unsub, secret)).toBe(true);
    expect(await unsubscribeFollow(unsub, secret)).toBe(true);
    await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef44",
      title: "Four",
    });
    expect((await processOutbox({ mailer, secret })).sent).toBe(0);
    expect(mailer.sent).toHaveLength(2);

    // Following again after unsubscribing needs a fresh confirmation.
    await requestFollow({ handle, slug: "followed", email }, { mailer, secret });
    expect(mailer.sent).toHaveLength(3);
  });

  it("drafts never notify, and unpublished/unknown series 404", async () => {
    const { requestFollow } = await followModule();
    const { getDb } = await import("./db");
    const { emailOutbox } = await import("@/src/db/schema");
    const { userId, seriesId, handle, repo } = await publishedSeries();
    const mailer = new FakeMailer();
    await requestFollow({ handle, slug: "followed", email: "a@b.co" }, { mailer, secret });
    await repo.unpublishSeries(userId, seriesId);
    const before = (await getDb().select().from(emailOutbox)).length;
    await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef45",
      title: "Draft part",
    });
    expect((await getDb().select().from(emailOutbox)).length).toBe(before);
    expect(
      await requestFollow({ handle, slug: "followed", email: "a@b.co" }, { mailer, secret }),
    ).toEqual({
      ok: false,
      code: "SERIES_NOT_FOUND",
    });
    expect(
      await requestFollow({ handle, slug: "followed", email: "nope" }, { mailer, secret }),
    ).toEqual({
      ok: false,
      code: "EMAIL_INVALID",
    });
  });

  it("skips queued mail when the follower unsubscribed or the series was unpublished; retries failures", async () => {
    const { requestFollow, processOutbox } = await followModule();
    const { confirmFollow } = await import("./follow-repository");
    const { userId, seriesId, handle, repo } = await publishedSeries();
    const mailer = new FakeMailer();
    await requestFollow({ handle, slug: "followed", email: "c@d.co" }, { mailer, secret });
    await confirmFollow(tokenFrom(mailer.sent[0], "/api/follow/confirm"));

    await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef46",
      title: "Five",
    });
    mailer.fail = true;
    const t0 = new Date();
    expect(await processOutbox({ mailer, secret, now: t0 })).toEqual({
      sent: 0,
      skipped: 0,
      failed: 1,
    });
    mailer.fail = false;
    // Backed off: not due again immediately.
    expect((await processOutbox({ mailer, secret, now: t0 })).sent).toBe(0);
    // Series unpublished meanwhile: skipped rather than sent.
    await repo.unpublishSeries(userId, seriesId);
    const later = new Date(t0.getTime() + 3_600_000);
    expect(await processOutbox({ mailer, secret, now: later })).toEqual({
      sent: 0,
      skipped: 1,
      failed: 0,
    });
  });

  it("cancels queued mail on unsubscribe so a later resubscribe can't receive stale messages", async () => {
    const { requestFollow, processOutbox } = await followModule();
    const { confirmFollow, unsubscribeFollow } = await import("./follow-repository");
    const { signUnsubscribeToken } = await import("@/src/modules/follow");
    const { getDb } = await import("./db");
    const { follows } = await import("@/src/db/schema");
    const { eq } = await import("drizzle-orm");
    const { userId, seriesId, handle, repo } = await publishedSeries();
    const mailer = new FakeMailer();
    await requestFollow({ handle, slug: "followed", email: "e@f.co" }, { mailer, secret });
    await confirmFollow(tokenFrom(mailer.sent[0], "/api/follow/confirm"));
    await repo.addPart(userId, seriesId, {
      url: "https://www.youtube.com/shorts/abcdef47",
      title: "Six",
    });

    const [row] = await getDb().select().from(follows).where(eq(follows.email, "e@f.co"));
    await unsubscribeFollow(signUnsubscribeToken(row!.id, secret), secret);
    await requestFollow({ handle, slug: "followed", email: "e@f.co" }, { mailer, secret });
    await confirmFollow(tokenFrom(mailer.sent[1], "/api/follow/confirm"));

    expect((await processOutbox({ mailer, secret })).sent).toBe(0);
    expect(mailer.sent).toHaveLength(2); // only the two confirmation mails
  });
});
