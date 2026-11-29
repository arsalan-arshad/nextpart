import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { analyticsEvents, parts, series, users } from "@/src/db/schema";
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
  input: {
    seriesId: string;
    visitorId: string;
    referrer?: string | null;
    source?: string | null;
    country?: string | null;
    city?: string | null;
    now?: Date;
  },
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
      insert into analytics_events
        (series_id, event_type, visitor_id, referrer, source, country, city, occurred_at)
      select ${input.seriesId}::uuid, 'page_view', ${input.visitorId}::uuid, ${referrer},
             ${input.source ?? null}, ${input.country ?? null}, ${input.city ?? null},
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
  /** Unique visitors by where they came from, most first. */
  sources: BreakdownRow[];
  /** Unique visitors by country, most first (null label = unknown). */
  countries: BreakdownRow[];
  /** Unique visitors by city, top 10. */
  cities: BreakdownRow[];
  hasData: boolean;
}

export interface BreakdownRow {
  label: string | null;
  /** Extra label (the country for a city). */
  detail?: string | null;
  visitors: number;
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
  const [sources, countries, cities] = await Promise.all([
    breakdown(db, analyticsEvents.source, seriesId, range),
    breakdown(db, analyticsEvents.country, seriesId, range),
    breakdown(db, analyticsEvents.city, seriesId, range, analyticsEvents.country, 10),
  ]);
  return {
    range,
    uniquePageViews,
    dailyPageViews: views?.daily ?? 0,
    uniqueClickers,
    clickThroughRate: clickThroughRate(uniquePageViews, uniqueClickers),
    funnel,
    sources,
    countries,
    cities,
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

/** Unique page-view visitors grouped by one column. `seriesId` null means the whole site. */
async function breakdown(
  db: Db,
  column: typeof analyticsEvents.source | typeof analyticsEvents.country | typeof analyticsEvents.city,
  seriesId: string | null,
  range: DateRange,
  detail?: typeof analyticsEvents.country,
  limit = 15,
): Promise<BreakdownRow[]> {
  const where = and(
    seriesId ? eq(analyticsEvents.seriesId, seriesId) : undefined,
    eq(analyticsEvents.eventType, "page_view"),
    gte(analyticsEvents.occurredAt, range.from),
    lt(analyticsEvents.occurredAt, range.to),
    detail ? sql`${column} is not null` : undefined,
  );
  const visitors = sql<number>`count(distinct ${analyticsEvents.visitorId})::int`;
  const query = db
    .select({ label: column, detail: detail ?? sql<null>`null`, visitors })
    .from(analyticsEvents)
    .where(where)
    .groupBy(column, ...(detail ? [detail] : []))
    .orderBy(desc(visitors))
    .limit(limit);
  return (await query) as BreakdownRow[];
}

export interface SiteAnalytics {
  range: DateRange;
  uniqueVisitors: number;
  pageViews: number;
  partClicks: number;
  newAccounts: number;
  sources: BreakdownRow[];
  countries: BreakdownRow[];
  topSeries: { seriesId: string; title: string; handle: string | null; slug: string; visitors: number }[];
}

/** Whole-site totals for the admin. */
export async function getSiteAnalytics(
  range: DateRange = rangeFromDays(DEFAULT_RANGE_DAYS, new Date()),
  db: Db = getDb(),
): Promise<SiteAnalytics> {
  const inRange = and(
    gte(analyticsEvents.occurredAt, range.from),
    lt(analyticsEvents.occurredAt, range.to),
  );
  const [totals] = await db
    .select({
      uniqueVisitors: sql<number>`count(distinct ${analyticsEvents.visitorId}) filter (where ${analyticsEvents.eventType} = 'page_view')::int`,
      pageViews: sql<number>`count(*) filter (where ${analyticsEvents.eventType} = 'page_view')::int`,
      partClicks: sql<number>`count(*) filter (where ${analyticsEvents.eventType} = 'part_click')::int`,
    })
    .from(analyticsEvents)
    .where(inRange);
  const [accounts] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(and(gte(users.createdAt, range.from), lt(users.createdAt, range.to)));
  const [sources, countries] = await Promise.all([
    breakdown(db, analyticsEvents.source, null, range),
    breakdown(db, analyticsEvents.country, null, range),
  ]);
  const visitors = sql<number>`count(distinct ${analyticsEvents.visitorId})::int`;
  const topSeries = await db
    .select({
      seriesId: series.id,
      title: series.title,
      handle: users.handle,
      slug: series.slug,
      visitors,
    })
    .from(analyticsEvents)
    .innerJoin(series, eq(series.id, analyticsEvents.seriesId))
    .innerJoin(users, eq(users.id, series.userId))
    .where(and(eq(analyticsEvents.eventType, "page_view"), inRange))
    .groupBy(series.id, users.handle)
    .orderBy(desc(visitors))
    .limit(10);
  return {
    range,
    uniqueVisitors: totals?.uniqueVisitors ?? 0,
    pageViews: totals?.pageViews ?? 0,
    partClicks: totals?.partClicks ?? 0,
    newAccounts: accounts?.n ?? 0,
    sources,
    countries,
    topSeries,
  };
}
