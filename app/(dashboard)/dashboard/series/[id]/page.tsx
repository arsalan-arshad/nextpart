import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AddPartForm } from "@/components/dashboard/add-part-form";
import { PartRow } from "@/components/dashboard/part-row";
import { SeriesForm } from "@/components/dashboard/series-form";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/dashboard/confirm-submit";
import { seriesUrl, shortUrl } from "@/src/config/brand";
import { requireSessionUserId } from "@/src/server/session";
import { countConfirmedFollowers } from "@/src/server/follow-repository";
import { getOwnedSeries, getUserHandle, listParts } from "@/src/server/series-repository";
import { deleteSeriesAction, publishAction, unpublishAction } from "../../actions";

export const metadata: Metadata = { title: "Edit series" };
export const dynamic = "force-dynamic";

export default async function EditSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();

  const userId = await requireSessionUserId();
  const series = await getOwnedSeries(userId, id);
  if (!series) notFound();
  const [handle, parts, followers] = await Promise.all([
    getUserHandle(userId),
    listParts(id),
    countConfirmedFollowers(id),
  ]);

  return (
    <main className="space-y-10">
      <div className="space-y-1">
        <Link href="/dashboard" className="text-sm text-muted-foreground underline">
          ← All series
        </Link>
        <h1 className="wrap-anywhere text-2xl font-semibold">{series.title}</h1>
        <p className="text-sm text-muted-foreground">
          {series.isPublished ? "Published" : "Draft (not visible to anyone else)"} · {followers}{" "}
          {followers === 1 ? "follower" : "followers"}
        </p>
        <p className="text-sm">
          <Link href={`/dashboard/series/${series.id}/preview`} className="underline">
            Preview how viewers will see it
          </Link>
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Details</h2>
        <SeriesForm
          series={{
            id: series.id,
            title: series.title,
            slug: series.slug,
            description: series.description,
            coverUrl: series.coverUrl,
            published: Boolean(series.publishedAt),
          }}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Parts ({parts.length})</h2>
        {parts.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No parts yet. Paste your first link below.
          </p>
        )}
        <ol className="space-y-3">
          {parts.map((part, i) => (
            <PartRow
              key={part.id}
              part={part}
              seriesId={series.id}
              isFirst={i === 0}
              isLast={i === parts.length - 1}
            />
          ))}
        </ol>
        <AddPartForm seriesId={series.id} partCount={parts.length} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Publish</h2>
        {!handle && (
          <p className="text-sm text-amber-700">
            Choose a handle on the{" "}
            <Link href="/dashboard" className="underline">
              dashboard
            </Link>{" "}
            before publishing.
          </p>
        )}
        {series.isPublished && handle && (
          <div className="space-y-1 text-sm">
            <p>
              Public link:{" "}
              <span className="break-all font-mono">{seriesUrl(handle, series.slug)}</span>
            </p>
            <p>
              Short link: <span className="break-all font-mono">{shortUrl(series.shortCode)}</span>
            </p>
          </div>
        )}
        <p className="text-sm">
          <Link href={`/dashboard/series/${series.id}/share`} className="underline">
            Share kit: links, QR, caption and sticker
          </Link>
        </p>
        <p className="text-sm">
          <Link href={`/dashboard/series/${series.id}/analytics`} className="underline">
            Analytics: views, clicks per part and drop-off
          </Link>
        </p>
        <div className="flex flex-wrap gap-2">
          {series.isPublished ? (
            <form action={unpublishAction}>
              <input type="hidden" name="id" value={series.id} />
              <Button type="submit" variant="outline">
                Unpublish
              </Button>
            </form>
          ) : (
            <form action={publishAction}>
              <input type="hidden" name="id" value={series.id} />
              <Button type="submit" disabled={parts.length === 0}>
                Publish
              </Button>
            </form>
          )}
          <form action={deleteSeriesAction}>
            <input type="hidden" name="id" value={series.id} />
            <ConfirmSubmit
              variant="ghost"
              className="text-red-600"
              message={`Delete “${series.title}” and all its parts? Its links stop working. This can't be undone.`}
            >
              Delete series
            </ConfirmSubmit>
          </form>
        </div>
        <p className="text-xs text-muted-foreground">
          {series.publishedAt
            ? "This series is published. Changes to parts and details go live as soon as you save."
            : parts.length === 0
              ? "Add at least one part to publish. Publishing also needs a handle and a slug."
              : "Publishing needs a handle, a slug and at least one part."}
        </p>
      </section>
    </main>
  );
}
