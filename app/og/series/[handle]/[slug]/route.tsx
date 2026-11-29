import { NextResponse } from "next/server";
import { renderCard } from "@/src/server/og/card";
import { pickCover } from "@/src/modules/series/cover";
import { getPublishedSeries } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ handle: string; slug: string }> },
) {
  const { handle, slug } = await params;
  const data = await getPublishedSeries(decodeURIComponent(handle).replace(/^@/, ""), slug);
  if (!data) return new NextResponse("Not found", { status: 404 });
  const n = data.parts.length;
  return renderCard({
    kicker: `A series by @${data.ownerHandle}`,
    title: data.title,
    subtitle: `${n} ${n === 1 ? "part" : "parts"}, in order. Watch from part 1 and pick up where you left off.`,
    parts: n,
    imageUrl: pickCover(data.coverUrl, data.parts.find((p) => p.thumbnailUrl)?.thumbnailUrl),
  });
}
