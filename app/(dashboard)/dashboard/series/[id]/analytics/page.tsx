import { cleanPartTitle } from "@/src/modules/series/part-title";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { formatPercent, parseRangeDays, rangeFromDays, RANGE_DAYS } from "@/src/modules/analytics";
import { getOwnedSeriesAnalytics } from "@/src/server/analytics-repository";
import { auth } from "@/src/server/auth";
import { BreakdownTable } from "@/components/analytics/breakdown-table";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

function dropOffLabel(value: number | null, position: number): string {
  if (value === null) return "–";
  if (value < 0) return `+${Math.round(-value * 100)}% vs part ${position - 1}`;
  return `${formatPercent(value)} dropped`;
}

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const session = await auth();
  // Pages render in parallel with the layout's guard, so check here too.
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const days = parseRangeDays((await searchParams).days);

  // Owner-only: someone else's series (or an unknown id) is a plain 404.
  const data = await getOwnedSeriesAnalytics(userId, id, rangeFromDays(days, new Date()));
  if (!data) notFound();
  const { series, stats } = data;

  return (
    <main className="space-y-8">
      <div className="space-y-1">
        <Link
          href={`/dashboard/series/${series.id}`}
          className="text-sm text-muted-foreground underline"
        >
          ← Back to series
        </Link>
        <h1 className="wrap-anywhere text-2xl font-semibold">Analytics: {series.title}</h1>
        <p className="text-sm text-muted-foreground">
          Only you can see this. Counts are anonymous: a cookie in the viewer&apos;s browser and an
          approximate country and city. No IP addresses or emails are stored.
        </p>
      </div>

      <nav aria-label="Date range" className="flex gap-2 text-sm">
        {RANGE_DAYS.map((d) => (
          <Link
            key={d}
            href={`/dashboard/series/${series.id}/analytics?days=${d}`}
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

      {!stats.hasData ? (
        <p
          data-testid="analytics-empty"
          className="rounded-md border border-dashed border-border p-6 text-sm text-muted-foreground"
        >
          {series.isPublished
            ? `No views or clicks in the last ${days} days yet. Share your link and check back.`
            : "This series isn't published yet, so nobody can view it. Publish it and share your link to start counting."}
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border p-4">
              <dt className="text-sm text-muted-foreground">Unique page views</dt>
              <dd data-testid="unique-views" className="text-2xl font-semibold">
                {stats.uniquePageViews}
              </dd>
            </div>
            <div className="rounded-lg border border-border p-4">
              <dt className="text-sm text-muted-foreground">Unique visitors who clicked</dt>
              <dd className="text-2xl font-semibold">{stats.uniqueClickers}</dd>
            </div>
            <div className="rounded-lg border border-border p-4">
              <dt className="text-sm text-muted-foreground">Viewed, then clicked</dt>
              <dd className="text-2xl font-semibold">{formatPercent(stats.clickThroughRate)}</dd>
            </div>
          </dl>

          <div className="grid gap-8 md:grid-cols-2">
            <BreakdownTable title="Where visitors came from" kind="source" rows={stats.sources} />
            <BreakdownTable title="Countries" kind="country" rows={stats.countries} />
          </div>
          <BreakdownTable title="Top cities" kind="city" rows={stats.cities} />
          <p className="text-xs text-muted-foreground">
            Places are approximate and come from the visitor&apos;s network, so a city can be off.
            Views from before this was added have no source or place.
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Funnel by part</h2>
            <p className="text-sm text-muted-foreground">
              Drop-off is the share of unique visitors who clicked the previous part but not this
              one: 1 − unique clicks on part N+1 ÷ unique clicks on part N.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Part</th>
                    <th className="py-2 pr-4 font-medium">Unique clicks</th>
                    <th className="py-2 pr-4 font-medium">Total clicks</th>
                    <th className="py-2 font-medium">Drop-off</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.funnel.map((step) => (
                    <tr
                      key={step.partId}
                      data-testid={`funnel-${step.position}`}
                      className="border-b border-border"
                    >
                      <td className="wrap-anywhere py-2 pr-4">
                        {step.position}. {cleanPartTitle(step.title) ?? `Part ${step.position}`}
                      </td>
                      <td className="py-2 pr-4">{step.uniqueClicks}</td>
                      <td className="py-2 pr-4">{step.totalClicks}</td>
                      <td className="py-2">{dropOffLabel(step.dropOff, step.position)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
