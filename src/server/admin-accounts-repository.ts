import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { reports, series, users } from "@/src/db/schema";
import { listLogins } from "@/src/server/login-log";
import { getDb } from "@/src/server/db";

type Db = ReturnType<typeof getDb>;

export const ACCOUNTS_PAGE_SIZE = 25;

export type AccountRow = {
  id: string;
  email: string;
  handle: string | null;
  name: string | null;
  createdAt: Date;
  suspendedAt: Date | null;
  verifiedAt: Date | null;
  seriesTotal: number;
  seriesPublished: number;
  followers: number;
  reportsAgainst: number;
};

const escapeLike = (v: string) => v.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Every account, newest first, with counts. `q` matches email, handle or name. */
export async function listAccounts(
  opts: { q?: string; page?: number; filter?: "suspended" | "verified" | "all" },
  db: Db = getDb(),
): Promise<{ rows: AccountRow[]; total: number; page: number; pages: number }> {
  const q = opts.q?.trim().slice(0, 80);
  const conds = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    conds.push(or(ilike(users.email, like), ilike(users.handle, like), ilike(users.name, like)));
  }
  if (opts.filter === "suspended") conds.push(sql`${users.suspendedAt} is not null`);
  if (opts.filter === "verified") conds.push(sql`${users.verifiedAt} is not null`);
  const where = conds.length ? and(...conds) : undefined;

  const [{ n } = { n: 0 }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(where);
  const pages = Math.max(1, Math.ceil(n / ACCOUNTS_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(opts.page ?? 1)), pages);

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      handle: users.handle,
      name: users.name,
      createdAt: users.createdAt,
      suspendedAt: users.suspendedAt,
      verifiedAt: users.verifiedAt,
      seriesTotal: sql<number>`(select count(*)::int from series s where s.user_id = users.id)`,
      seriesPublished: sql<number>`(select count(*)::int from series s where s.user_id = users.id and s.is_published)`,
      followers: sql<number>`(select count(*)::int from follows f join series s on s.id = f.series_id where s.user_id = users.id and f.confirmed_at is not null and f.unsubscribed_at is null)`,
      reportsAgainst: sql<number>`(select count(*)::int from reports r where r.user_id = users.id or r.series_id in (select s.id from series s where s.user_id = users.id))`,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(ACCOUNTS_PAGE_SIZE)
    .offset((page - 1) * ACCOUNTS_PAGE_SIZE);
  return { rows, total: n, page, pages };
}

export type AccountDetail = {
  user: typeof users.$inferSelect;
  series: {
    id: string;
    slug: string;
    title: string;
    isPublished: boolean;
    hiddenAt: Date | null;
    createdAt: Date;
    partCount: number;
    followers: number;
  }[];
  reports: { id: string; reason: string; status: string; createdAt: Date }[];
  logins: { at: Date; country: string | null; city: string | null }[];
};

export async function getAccountDetail(
  id: string,
  db: Db = getDb(),
): Promise<AccountDetail | null> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) return null;
  const list = await db
    .select({
      id: series.id,
      slug: series.slug,
      title: series.title,
      isPublished: series.isPublished,
      hiddenAt: series.hiddenAt,
      createdAt: series.createdAt,
      partCount: sql<number>`(select count(*)::int from parts p where p.series_id = series.id)`,
      followers: sql<number>`(select count(*)::int from follows f where f.series_id = series.id and f.confirmed_at is not null and f.unsubscribed_at is null)`,
    })
    .from(series)
    .where(eq(series.userId, id))
    .orderBy(desc(series.createdAt));
  const rep = await db
    .select({
      id: reports.id,
      reason: reports.reason,
      status: reports.status,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .where(
      or(
        eq(reports.userId, id),
        sql`reports.series_id in (select s.id from series s where s.user_id = ${id})`,
      ),
    )
    .orderBy(desc(reports.createdAt))
    .limit(50);
  const logins = await listLogins(id, 20, db);
  return { user, series: list, reports: rep, logins };
}
