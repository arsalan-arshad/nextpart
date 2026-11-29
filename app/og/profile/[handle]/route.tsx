import { NextResponse } from "next/server";
import { pickCover } from "@/src/modules/series/cover";
import { renderCard } from "@/src/server/og/card";
import { getPublicProfile } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const data = await getPublicProfile(decodeURIComponent(handle).replace(/^@/, ""));
  if (!data) return new NextResponse("Not found", { status: 404 });
  const n = data.series.length;
  return renderCard({
    kicker: "Series on NextPart",
    title: `@${data.handle}`,
    subtitle: n
      ? `${n} ${n === 1 ? "series" : "series"}, every part in order.`
      : "Multi-part videos, in order.",
    imageUrl: pickCover(data.series[0]?.coverUrl, null),
  });
}
