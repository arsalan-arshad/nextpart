import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Cover } from "@/components/series/cover";
import { pickCover } from "@/src/modules/series/cover";
import { cleanPartTitle } from "@/src/modules/series/part-title";
import { requireSessionUserId } from "@/src/server/session";
import { getOwnedSeries, getUserHandle, listParts } from "@/src/server/series-repository";

// Only the owner can open this, so drafts stay private. Nothing here is recorded: no page view,
// no click, and no progress is saved.
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};

export default async function PreviewSeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const userId = await requireSessionUserId();
  const series = await getOwnedSeries(userId, id);
  if (!series) notFound();
  const [handle, parts] = await Promise.all([getUserHandle(userId), listParts(id)]);
  const cover = pickCover(series.coverUrl, parts[0]?.thumbnailUrl);

  return (
    <main className="mx-auto max-w-xl space-y-6">
      <div
        role="status"
        className="space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
      >
        <p className="font-medium">
          Preview.{" "}
          {series.isPublished
            ? "This is how viewers see your series."
            : "Only you can see this. It goes live when you publish."}
        </p>
        <p>
          Watch buttons open your videos directly, and nothing you do here is counted.{" "}
          <Link href={`/dashboard/series/${series.id}`} className="font-medium underline">
            Back to editing
          </Link>
        </p>
      </div>

      <header className="space-y-3">
        {cover && <Cover src={cover} label="" className="aspect-video w-full" />}
        {handle && (
          <p className="text-sm">
            <span className="inline-block rounded-full border border-border bg-card px-3 py-1 font-medium">
              @{handle}
            </span>
          </p>
        )}
        <h1 className="wrap-anywhere text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">
          {series.title}
        </h1>
        {series.description && (
          <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
            {series.description}
          </p>
        )}
      </header>

      {parts.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          No parts yet. Add your first link on the edit page.
        </p>
      ) : (
        <ol className="space-y-4">
          {parts.map((part) => (
            <li
              key={part.id}
              className="flex gap-3 rounded-2xl border border-border bg-card p-3"
              data-testid={`preview-part-${part.position}`}
            >
              <Cover
                src={part.thumbnailUrl}
                label={String(part.position)}
                className="w-20 shrink-0 sm:w-24"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">
                    Part {part.position} · {PLATFORM_LABEL[part.platform] ?? part.platform}
                  </p>
                  <h2 className="wrap-anywhere font-display text-lg font-bold leading-snug">
                    {cleanPartTitle(part.title) ?? `Part ${part.position}`}
                  </h2>
                </div>
                <a
                  href={part.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 sm:w-auto"
                >
                  Watch part {part.position}
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
