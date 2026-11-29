import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { analyticsEvents, parts, series } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import {
  buildFunnel,
  clickThroughRate,
  rangeFromDays,
  truncateReferrer,
  utcDayStart,
  DEFAULT_RANGE_DAYS,
  type DateRange,
  type FunnelStep,
} from "@/src/modules/analytics";

type Db = ReturnType<typeof getDb>;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Record at most one `page_view` per (series, visitor, UTC date). The check and the
 * insert are one statement (INSERT ... SELECT ... WHERE NOT EXISTS), serialised per
 * (series, visitor) with a transaction-scoped advisory lock so two concurrent requests
 * cannot both pass the check. No schema change needed. Returns true when a row was added.
 */
export async function recordPageView(
  input: { seriesId: string; visitorId: string; referrer?: string | null; now?: Date },
  db: Db = getDb(),
): Promise<boolean> {
  const now = input.now ?? new Date();
  const dayStart = utcDayStart(now);
  const dayEnd = new Date(dayStart.getTime() + DAY_MS);
  const referrer = truncateReferrer(input.referrer);
  const lockKey = `page_view:${input.seriesId}:${input.visitorId}`;

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
    const inserted = await tx.execute(sql`
      insert into analytics_events (series_id, event_type, visitor_id, referrer, occurred_at)
      select ${input.seriesId}::uuid, 'page_view', ${input.visitorId}::uuid, ${referrer},
             ${now.toISOString()}::timestamptz
      where not exists (
        select 1 from analytics_events
        where series_id = ${input.seriesId}::uuid
          and visitor_id = ${input.visitorId}::uuid
          and event_type = 'page_view'
          and occurred_at >= ${dayStart.toISOString()}::timestamptz
          and occurred_at < ${dayEnd.toISOString()}::timestamptz
      )
      returning id
    `);
    return inserted.length > 0;
  });
}

/** Every click counts (no daily dedupe); unique visitors are derived at query time. */
export async function recordPartClick(
  input: { seriesId: string; partId: string; visitorId: string; now?: Date },
  db: Db = getDb(),
): Promise<void> {
  await db.insert(analyticsEvents).values({
    seriesId: input.seriesId,
    partId: input.partId,
    eventType: "part_click",
    visitorId: input.visitorId,
    ...(input.now ? { occurredAt: input.now } : {}),
  });
}

export interface SeriesAnalytics {
  range: DateRange;
  /** Distinct visitors who viewed the page in the range. */
  uniquePageViews: number;
  /** Daily-deduped page_view rows in the range (one per visitor per UTC day). */
  dailyPageViews: number;
  /** Distinct visitors who clicked any part. */
  uniqueClickers: number;
  /** Share of page-view visitors who clicked something; null with no views. */
  clickThroughRate: number | null;
  funnel: FunnelStep[];
  hasData: boolean;
}

/** Per-series stats for a date range. Does NOT check ownership: see getOwnedSeriesAnalytics. */
export async function getSeriesAnalytics(
  seriesId: string,
  range: DateRange = rangeFromDays(DEFAULT_RANGE_DAYS, new Date()),
  db: Db = getDb(),
): Promise<SeriesAnalytics> {
  const inRange = (type: string) =>
    and(
      eq(analyticsEvents.seriesId, seriesId),
      eq(analyticsEvents.eventType, type),
      gte(analyticsEvents.occurredAt, range.from),
      lt(analyticsEvents.occurredAt, range.to),
    );

  const [views] = await db
    .select({
      daily: sql<number>`count(*)::int`,
      unique: sql<number>`count(distinct ${analyticsEvents.visitorId})::int`,
    })
    .from(analyticsEvents)
    .where(inRange("page_view"));

  const [clickers] = await db
    .select({ unique: sql<number>`count(distinct ${analyticsEvents.visitorId})::int` })
    .from(analyticsEvents)
    .where(inRange("part_click"));

  const rows = await db
    .select({
      partId: parts.id,
      position: parts.position,
      title: parts.title,
      totalClicks: sql<number>`count(${analyticsEvents.id})::int`,
      uniqueClicks: sql<number>`count(distinct ${analyticsEvents.visitorId})::int`,
    })
    .from(parts)
    .leftJoin(
      analyticsEvents,
      and(
        eq(analyticsEvents.partId, parts.id),
        eq(analyticsEvents.eventType, "part_click"),
        gte(analyticsEvents.occurredAt, range.from),
        lt(analyticsEvents.occurredAt, range.to),
      ),
    )
    .where(eq(parts.seriesId, seriesId))
    .groupBy(parts.id)
    .orderBy(asc(parts.position));

  const uniquePageViews = views?.unique ?? 0;
  const uniqueClickers = clickers?.unique ?? 0;
  const funnel = buildFunnel(rows);
  return {
    range,
    uniquePageViews,
    dailyPageViews: views?.daily ?? 0,
    uniqueClickers,
    clickThroughRate: clickThroughRate(uniquePageViews, uniqueClickers),
    funnel,
    hasData: uniquePageViews > 0 || funnel.some((s) => s.totalClicks > 0),
  };
}

/** Owner-only: returns null (so callers 404) when the series is not the user's. */
export async function getOwnedSeriesAnalytics(
  userId: string,
  seriesId: string,
  range?: DateRange,
  db: Db = getDb(),
) {
  const [owned] = await db
    .select({
      id: series.id,
      title: series.title,
      isPublished: series.isPublished,
    })
    .from(series)
    .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
    .limit(1);
  if (!owned) return null;
  return { series: owned, stats: await getSeriesAnalytics(seriesId, range, db) };
}
