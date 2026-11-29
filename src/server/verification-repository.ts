import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { users, verificationRequests } from "@/src/db/schema";
import { getDb } from "@/src/server/db";

type Db = ReturnType<typeof getDb>;

export type VerificationState = {
  verifiedAt: Date | null;
  pending: { platform: string; profileUrl: string; code: string } | null;
  lastRejected: boolean;
};

export async function getVerificationState(
  userId: string,
  db: Db = getDb(),
): Promise<VerificationState> {
  const [u] = await db
    .select({ verifiedAt: users.verifiedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const [latest] = await db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.userId, userId))
    .orderBy(sql`${verificationRequests.createdAt} desc`)
    .limit(1);
  return {
    verifiedAt: u?.verifiedAt ?? null,
    pending:
      latest?.status === "pending"
        ? { platform: latest.platform, profileUrl: latest.profileUrl, code: latest.code }
        : null,
    lastRejected: latest?.status === "rejected",
  };
}

/** Replaces nothing: one pending request per user is enforced by a partial unique index. */
export async function createVerificationRequest(
  input: { userId: string; platform: string; profileUrl: string; code: string },
  db: Db = getDb(),
): Promise<void> {
  await db.insert(verificationRequests).values(input);
}

export async function cancelVerificationRequest(userId: string, db: Db = getDb()): Promise<void> {
  await db
    .delete(verificationRequests)
    .where(
      and(eq(verificationRequests.userId, userId), eq(verificationRequests.status, "pending")),
    );
}

export type PendingVerification = {
  id: string;
  platform: string;
  profileUrl: string;
  code: string;
  createdAt: Date;
  handle: string | null;
  email: string | null;
};

export async function listPendingVerifications(db: Db = getDb()): Promise<PendingVerification[]> {
  return db
    .select({
      id: verificationRequests.id,
      platform: verificationRequests.platform,
      profileUrl: verificationRequests.profileUrl,
      code: verificationRequests.code,
      createdAt: verificationRequests.createdAt,
      handle: users.handle,
      email: users.email,
    })
    .from(verificationRequests)
    .innerJoin(users, eq(users.id, verificationRequests.userId))
    .where(eq(verificationRequests.status, "pending"))
    .orderBy(asc(verificationRequests.createdAt))
    .limit(100);
}

/** Admin decision. Approving stamps the user as verified. */
export async function resolveVerification(
  id: string,
  approve: boolean,
  db: Db = getDb(),
): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .update(verificationRequests)
      .set({ status: approve ? "approved" : "rejected", resolvedAt: new Date() })
      .where(and(eq(verificationRequests.id, id), eq(verificationRequests.status, "pending")))
      .returning({ userId: verificationRequests.userId });
    if (row && approve) {
      await tx
        .update(users)
        .set({ verifiedAt: new Date() })
        .where(and(eq(users.id, row.userId), isNull(users.verifiedAt)));
    }
  });
}
