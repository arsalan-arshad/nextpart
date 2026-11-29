import Link from "next/link";
import { BreakdownTable } from "@/components/analytics/breakdown-table";
import { parseRangeDays, rangeFromDays, RANGE_DAYS } from "@/src/modules/analytics";
import { requireAdmin } from "@/src/server/admin-auth";
import { getSiteAnalytics } from "@/src/server/analytics-repository";
import { AdminNav } from "../admin-nav";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  await requireAdmin();
  const days = parseRangeDays((await searchParams).days);
  const s = await getSiteAnalytics(rangeFromDays(days, new Date()));
  const stat = (label: string, value: number) => (
    <div className="rounded-lg border border-border p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
    </div>
  );
  return (
    <main className="space-y-8">
      <h1 className="text-2xl font-semibold">Analytics</h1>
      <AdminNav current="analytics" />
      <nav aria-label="Date range" className="flex gap-2 text-sm">
        {RANGE_DAYS.map((d) => (
          <Link
            key={d}
            href={`/admin/analytics?days=${d}`}
            aria-current={d === days ? "page" : undefined}
            className={
              d === days
                ? "rounded-md border border-primary bg-primary px-3 py-1 text-primary-foreground"
                : "rounded-md border border-border px-3 py-1 underline"
            }
          >
            Last {d} days
          </Link>
        ))}
      </nav>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stat("Unique visitors", s.uniqueVisitors)}
        {stat("Page views (one per visitor per day)", s.pageViews)}
        {stat("Part clicks", s.partClicks)}
        {stat("New accounts", s.newAccounts)}
      </dl>
      <div className="grid gap-8 md:grid-cols-2">
        <BreakdownTable title="Where visitors came from" kind="source" rows={s.sources} />
        <BreakdownTable title="Countries" kind="country" rows={s.countries} />
      </div>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Top series</h2>
        {s.topSeries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No views yet.</p>
        ) : (
          <ol className="space-y-1 text-sm">
            {s.topSeries.map((t) => (
              <li key={t.seriesId}>
                {t.handle ? (
                  <a href={`/@${t.handle}/${t.slug}`} target="_blank" rel="noreferrer" className="underline">
                    {t.title}
                  </a>
                ) : (
                  t.title
                )}{" "}
                <span className="text-muted-foreground">
                  {t.handle ? `@${t.handle}` : ""} · {t.visitors} unique visitor{t.visitors === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
