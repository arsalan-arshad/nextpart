import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ShareKit } from "@/components/dashboard/share-kit";
import { seriesUrl, shortUrl } from "@/src/config/brand";
import { defaultCaption, stickerSvg } from "@/src/lib/share-assets";
import { requireSessionUserId } from "@/src/server/session";
import { buildQr } from "@/src/server/qr";
import { getOwnedSeries, getUserHandle } from "@/src/server/series-repository";

export const metadata: Metadata = { title: "Share" };
export const dynamic = "force-dynamic";

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const userId = await requireSessionUserId();
  const series = await getOwnedSeries(userId, id);
  if (!series) notFound();
  const handle = await getUserHandle(userId);

  const short = shortUrl(series.shortCode);
  const qr = await buildQr(`${short}?src=qr`);

  return (
    <main className="space-y-8">
      <div className="space-y-1">
        <Link
          href={`/dashboard/series/${series.id}`}
          className="text-sm text-muted-foreground underline"
        >
          ← Back to series
        </Link>
        <h1 className="wrap-anywhere text-2xl font-semibold">Share: {series.title}</h1>
      </div>

      {(!series.isPublished || !handle) && (
        <p
          role="status"
          className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        >
          {handle
            ? "This series isn't published yet, so these links show a 404 until you publish it."
            : "Choose a handle and publish the series: until then these links show a 404."}
        </p>
      )}

      <ShareKit
        canonicalUrl={handle ? seriesUrl(handle, series.slug) : "Choose a handle first"}
        shortUrl={short}
        defaultCaption={defaultCaption(short)}
        qrSvg={qr.svg}
        qrPngDataUrl={qr.pngDataUrl}
        stickerSvgPlain={stickerSvg()}
        stickerSvgWithUrl={stickerSvg({ url: short })}
        fileBase={series.slug}
      />
    </main>
  );
}
