import { desc, eq } from "drizzle-orm";
import { loginEvents } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { geoFromHeaders } from "@/src/server/geoip";

type Db = ReturnType<typeof getDb>;

/** Record one sign-in with its approximate place. Never throws; a sign-in must not fail on this. */
export async function recordLogin(userId: string, headers: Headers, db: Db = getDb()): Promise<void> {
  try {
    const geo = await geoFromHeaders(headers);
    await db.insert(loginEvents).values({ userId, country: geo.country, city: geo.city });
  } catch (error) {
    console.error("login log failed", error);
  }
}

export async function listLogins(userId: string, limit = 20, db: Db = getDb()) {
  return db
    .select({ at: loginEvents.occurredAt, country: loginEvents.country, city: loginEvents.city })
    .from(loginEvents)
    .where(eq(loginEvents.userId, userId))
    .orderBy(desc(loginEvents.occurredAt))
    .limit(limit);
}
