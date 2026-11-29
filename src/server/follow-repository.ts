import { randomUUID } from "node:crypto";
import { and, asc, eq, isNotNull, isNull, lt, lte, sql } from "drizzle-orm";
import { emailOutbox, follows, parts, series, users } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import {
  generateToken,
  hashToken,
  signUnsubscribeToken,
  subscribeAction,
  followState,
  verifyUnsubscribeToken,
  type SubscribeAction,
} from "@/src/modules/follow";

type Db = ReturnType<typeof getDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export interface StartFollowResult {
  action: SubscribeAction;
  followId: string;
  /** Raw confirm token: exists only here, to be put in the email link. */
  confirmToken: string | null;
}

/**
 * Create or refresh a follow. Pending → new confirm token (resend); unsubscribed →
 * back to pending with a fresh token (consent is not reused); confirmed → no change.
 */
export async function startFollow(
  input: { seriesId: string; email: string; secret: string },
  db: Db = getDb(),
): Promise<StartFollowResult> {
  const confirmToken = generateToken();
  const confirmHash = hashToken(confirmToken);
  const followId = randomUUID();

  const inserted = await db
    .insert(follows)
    .values({
      id: followId,
      seriesId: input.seriesId,
      email: input.email,
      confirmTokenHash: confirmHash,
      unsubscribeTokenHash: hashToken(signUnsubscribeToken(followId, input.secret)),
    })
    .onConflictDoNothing({ target: [follows.seriesId, follows.email] })
    .returning({ id: follows.id });
  if (inserted[0]) return { action: "create", followId, confirmToken };

  const [existing] = await db
    .select()
    .from(follows)
    .where(and(eq(follows.seriesId, input.seriesId), eq(follows.email, input.email)))
    .limit(1);
  if (!existing) throw new Error("follow vanished mid-request");

  const action = subscribeAction(followState(existing));
  if (action === "noop") return { action, followId: existing.id, confirmToken: null };

  await db
    .update(follows)
    .set({
      confirmTokenHash: confirmHash,
      ...(action === "resubscribe" ? { confirmedAt: null, unsubscribedAt: null } : {}),
    })
    .where(eq(follows.id, existing.id));
  return { action, followId: existing.id, confirmToken };
}

/** Single use: the confirm hash is replaced with a random one on success. */
export async function confirmFollow(
  token: string,
  db: Db = getDb(),
  now = new Date(),
): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const rows = await db
    .update(follows)
    .set({ confirmedAt: now, confirmTokenHash: hashToken(generateToken()) })
    .where(
      and(
        eq(follows.confirmTokenHash, hashToken(token)),
        isNull(follows.confirmedAt),
        isNull(follows.unsubscribedAt),
      ),
    )
    .returning({ id: follows.id });
  return rows.length === 1;
}

/** Idempotent. Returns false only for an invalid token. */
export async function unsubscribeFollow(
  token: string,
  secret: string,
  db: Db = getDb(),
  now = new Date(),
): Promise<boolean> {
  const followId = token.length <= 200 ? verifyUnsubscribeToken(token, secret) : null;
  if (!followId) return false;
  await db
    .update(follows)
    .set({ unsubscribedAt: now })
    .where(and(eq(follows.id, followId), isNull(follows.unsubscribedAt)));
  // Cancel mail already queued for this follower so a later resubscribe can't receive it.
  await db
    .update(emailOutbox)
    .set({ sentAt: now, lastError: "skipped: unsubscribed" })
    .where(and(isNull(emailOutbox.sentAt), sql`${emailOutbox.payload}->>'followId' = ${followId}`));
  const [row] = await db
    .select({ id: follows.id })
    .from(follows)
    .where(eq(follows.id, followId))
    .limit(1);
  return Boolean(row);
}

/**
 * Queue one `part_added` email per confirmed, still-subscribed follower.
 * Called inside the add-part transaction, only for published series.
 */
export async function enqueuePartAdded(tx: Tx, seriesId: string, partId: string): Promise<number> {
  const followers = await tx
    .select({ id: follows.id, email: follows.email })
    .from(follows)
    .where(
      and(
        eq(follows.seriesId, seriesId),
        isNotNull(follows.confirmedAt),
        isNull(follows.unsubscribedAt),
      ),
    );
  if (followers.length === 0) return 0;
  await tx.insert(emailOutbox).values(
    followers.map((f) => ({
      kind: "part_added",
      toEmail: f.email,
      payload: { followId: f.id, seriesId, partId },
    })),
  );
  return followers.length;
}

export async function countConfirmedFollowers(seriesId: string, db: Db = getDb()): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(follows)
    .where(
      and(
        eq(follows.seriesId, seriesId),
        isNotNull(follows.confirmedAt),
        isNull(follows.unsubscribedAt),
      ),
    );
  return row?.n ?? 0;
}

/* --------------------------------- outbox ---------------------------------- */

export const MAX_ATTEMPTS = 5;

export interface DueOutboxItem {
  id: string;
  toEmail: string;
  followId: string;
  seriesTitle: string;
  seriesSlug: string;
  ownerHandle: string;
  partPosition: number;
  partTitle: string | null;
  attempts: number;
  /** Still deliverable? Re-checked at send time (unsubscribed / unpublished since queueing). */
  deliverable: boolean;
}

/** Claim a batch of due rows (SKIP LOCKED so overlapping cron runs don't double-send). */
export async function claimDueOutbox(tx: Tx, limit: number, now: Date): Promise<DueOutboxItem[]> {
  const due = await tx
    .select()
    .from(emailOutbox)
    .where(
      and(
        isNull(emailOutbox.sentAt),
        lt(emailOutbox.attempts, MAX_ATTEMPTS),
        lte(emailOutbox.scheduledAt, now),
        eq(emailOutbox.kind, "part_added"),
      ),
    )
    .orderBy(asc(emailOutbox.scheduledAt))
    .limit(limit)
    .for("update", { skipLocked: true });

  const items: DueOutboxItem[] = [];
  for (const row of due) {
    const p = row.payload as { followId?: string; partId?: string };
    const [info] =
      p.followId && p.partId
        ? await tx
            .select({
              followConfirmed: follows.confirmedAt,
              followUnsub: follows.unsubscribedAt,
              title: series.title,
              slug: series.slug,
              published: series.isPublished,
              hidden: series.hiddenAt,
              suspended: users.suspendedAt,
              handle: users.handle,
              position: parts.position,
              partTitle: parts.title,
            })
            .from(follows)
            .innerJoin(series, eq(series.id, follows.seriesId))
            .innerJoin(users, eq(users.id, series.userId))
            .innerJoin(parts, and(eq(parts.id, p.partId), eq(parts.seriesId, series.id)))
            .where(eq(follows.id, p.followId))
            .limit(1)
        : [];
    items.push({
      id: row.id,
      toEmail: row.toEmail,
      followId: p.followId ?? "",
      seriesTitle: info?.title ?? "",
      seriesSlug: info?.slug ?? "",
      ownerHandle: info?.handle ?? "",
      partPosition: info?.position ?? 0,
      partTitle: info?.partTitle ?? null,
      attempts: row.attempts,
      deliverable: Boolean(
        info &&
        info.published &&
        !info.hidden &&
        !info.suspended &&
        info.handle &&
        info.followConfirmed &&
        !info.followUnsub,
      ),
    });
  }
  return items;
}

export async function markOutboxSent(db: Db | Tx, id: string, now: Date, note?: string) {
  await db
    .update(emailOutbox)
    .set({ sentAt: now, lastError: note ?? null })
    .where(eq(emailOutbox.id, id));
}

export async function markOutboxFailed(
  db: Db | Tx,
  id: string,
  attempts: number,
  now: Date,
  error: string,
) {
  const backoffMs = Math.min(attempts + 1, MAX_ATTEMPTS) * 15 * 60_000;
  await db
    .update(emailOutbox)
    .set({
      attempts: attempts + 1,
      lastError: error.slice(0, 300),
      scheduledAt: new Date(now.getTime() + backoffMs),
    })
    .where(eq(emailOutbox.id, id));
}

/** How long a claimed row stays invisible to other runs while its mail is being sent. */
export const LEASE_MS = 10 * 60_000;

/**
 * Claim a batch in a short transaction and push `scheduled_at` forward (a lease), so the
 * network sends happen outside any transaction and a crash re-sends at most the rows
 * claimed but not yet marked (at-least-once), never a whole batch's worth of finished mail.
 */
export async function leaseDueOutbox(db: Db, limit: number, now: Date): Promise<DueOutboxItem[]> {
  return db.transaction(async (tx) => {
    const items = await claimDueOutbox(tx, limit, now);
    for (const item of items) {
      await tx
        .update(emailOutbox)
        .set({ scheduledAt: new Date(now.getTime() + LEASE_MS) })
        .where(eq(emailOutbox.id, item.id));
    }
    return items;
  });
}
