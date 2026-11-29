import { and, desc, eq, sql } from "drizzle-orm";
import { moderationLog, reports, series, users } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import type { ReportReason, ReportTarget } from "@/src/modules/moderation";

type Db = ReturnType<typeof getDb>;

export type NewReport = {
  targetType: ReportTarget;
  /** series id for targetType "series", user id for "profile" */
  targetId: string;
  reason: ReportReason;
  note: string | null;
  contact: string | null;
};

/** Resolve a public target (handle + optional slug) to ids; null when it is not public. */
export async function findReportTarget(
  handle: string,
  slug: string | null,
  db: Db = getDb(),
): Promise<{ targetType: ReportTarget; targetId: string; label: string } | null> {
  const [user] = await db
    .select({ id: users.id, handle: users.handle })
    .from(users)
    .where(eq(users.handle, handle.toLowerCase()))
    .limit(1);
  if (!user?.handle) return null;
  if (!slug) return { targetType: "profile", targetId: user.id, label: `@${user.handle}` };
  const [row] = await db
    .select({ id: series.id, title: series.title })
    .from(series)
    .where(and(eq(series.userId, user.id), eq(series.slug, slug), eq(series.isPublished, true)))
    .limit(1);
  return row ? { targetType: "series", targetId: row.id, label: row.title } : null;
}

export async function createReport(input: NewReport, db: Db = getDb()): Promise<string> {
  const [row] = await db
    .insert(reports)
    .values({
      targetType: input.targetType,
      seriesId: input.targetType === "series" ? input.targetId : null,
      userId: input.targetType === "profile" ? input.targetId : null,
      reason: input.reason,
      note: input.note,
      contact: input.contact,
    })
    .returning({ id: reports.id });
  return row!.id;
}

export type ReportRow = {
  id: string;
  targetType: string;
  reason: string;
  note: string | null;
  contact: string | null;
  status: string;
  createdAt: Date;
  seriesId: string | null;
  seriesTitle: string | null;
  seriesHidden: boolean;
  seriesPath: string | null;
  userId: string | null;
  handle: string | null;
  suspended: boolean;
  sameTargetReports: number;
};

/** Reports with their target, newest first. */
export async function listReports(
  status: "open" | "closed",
  db: Db = getDb(),
): Promise<ReportRow[]> {
  const rows = await db
    .select({
      id: reports.id,
      targetType: reports.targetType,
      reason: reports.reason,
      note: reports.note,
      contact: reports.contact,
      status: reports.status,
      createdAt: reports.createdAt,
      seriesId: reports.seriesId,
      seriesTitle: series.title,
      seriesSlug: series.slug,
      hiddenAt: series.hiddenAt,
      seriesOwnerId: series.userId,
      userId: reports.userId,
    })
    .from(reports)
    .leftJoin(series, eq(series.id, reports.seriesId))
    .where(status === "open" ? eq(reports.status, "open") : sql`${reports.status} <> 'open'`)
    .orderBy(desc(reports.createdAt))
    .limit(200);

  const out: ReportRow[] = [];
  for (const r of rows) {
    const ownerId = r.userId ?? r.seriesOwnerId;
    const [owner] = ownerId
      ? await db
          .select({ handle: users.handle, suspendedAt: users.suspendedAt })
          .from(users)
          .where(eq(users.id, ownerId))
          .limit(1)
      : [];
    const [{ n } = { n: 0 }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(reports)
      .where(r.seriesId ? eq(reports.seriesId, r.seriesId) : eq(reports.userId, r.userId!));
    out.push({
      id: r.id,
      targetType: r.targetType,
      reason: r.reason,
      note: r.note,
      contact: r.contact,
      status: r.status,
      createdAt: r.createdAt,
      seriesId: r.seriesId,
      seriesTitle: r.seriesTitle,
      seriesHidden: Boolean(r.hiddenAt),
      seriesPath: r.seriesSlug && owner?.handle ? `/@${owner.handle}/${r.seriesSlug}` : null,
      userId: ownerId ?? null,
      handle: owner?.handle ?? null,
      suspended: Boolean(owner?.suspendedAt),
      sameTargetReports: n,
    });
  }
  return out;
}

export type ModerationAction =
  | "dismiss"
  | "hide_series"
  | "restore_series"
  | "suspend_user"
  | "restore_user"
  | "verify_user"
  | "unverify_user";

/**
 * Apply one admin action and log it. Suspending a user hides all of their series; restoring
 * the user un-hides all of them (a series hidden on its own before is un-hidden too).
 */
export async function applyModeration(
  input: { action: ModerationAction; reportId?: string; seriesId?: string; userId?: string },
  db: Db = getDb(),
): Promise<void> {
  await db.transaction(async (tx) => {
    const now = new Date();
    if (input.action === "hide_series" && input.seriesId) {
      await tx.update(series).set({ hiddenAt: now }).where(eq(series.id, input.seriesId));
    } else if (input.action === "restore_series" && input.seriesId) {
      await tx.update(series).set({ hiddenAt: null }).where(eq(series.id, input.seriesId));
    } else if (input.action === "suspend_user" && input.userId) {
      await tx.update(users).set({ suspendedAt: now }).where(eq(users.id, input.userId));
      await tx.update(series).set({ hiddenAt: now }).where(eq(series.userId, input.userId));
    } else if (input.action === "restore_user" && input.userId) {
      await tx.update(users).set({ suspendedAt: null }).where(eq(users.id, input.userId));
      await tx.update(series).set({ hiddenAt: null }).where(eq(series.userId, input.userId));
    } else if (input.action === "verify_user" && input.userId) {
      await tx.update(users).set({ verifiedAt: now }).where(eq(users.id, input.userId));
    } else if (input.action === "unverify_user" && input.userId) {
      await tx.update(users).set({ verifiedAt: null }).where(eq(users.id, input.userId));
    }
    if (input.reportId) {
      await tx
        .update(reports)
        .set({
          status: input.action === "dismiss" ? "dismissed" : "actioned",
          resolvedAt: now,
        })
        .where(eq(reports.id, input.reportId));
    }
    await tx.insert(moderationLog).values({
      action: input.action,
      reportId: input.reportId ?? null,
      seriesId: input.seriesId ?? null,
      userId: input.userId ?? null,
    });
  });
}

export async function isSuspended(userId: string, db: Db = getDb()): Promise<boolean> {
  const [row] = await db
    .select({ s: users.suspendedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return Boolean(row?.s);
}
