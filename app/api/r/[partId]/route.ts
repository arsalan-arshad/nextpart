import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { parseVisitorId, VISITOR_COOKIE } from "@/src/lib/visitor";
import { normalizePartUrl } from "@/src/modules/series";
import { recordPartClick } from "@/src/server/analytics-repository";
import { rateLimit } from "@/src/server/rate-limit";
import { getPartRedirect } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

const MINUTE = 60_000;

/**
 * Abuse limits for click *recording*. Keyed on the anonymous visitor cookie (never an IP
 * address) plus one coarse process-wide bucket, which also covers clients that discard
 * cookies. Over the limit the viewer is still redirected; the click just isn't counted.
 */
function mayRecordClick(visitorId: string): boolean {
  return rateLimit(`r:v:${visitorId}`, 30, MINUTE) && rateLimit("r:all", 1200, MINUTE);
}

/**
 * Outbound redirect to the creator's own video URL. Only resolves parts of a
 * published series; the stored URL is re-checked against the host allowlist so
 * this can never become an open redirect. Records a `part_click` for published
 * series only, and never lets a recording failure stop the redirect.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ partId: string }> },
) {
  const { partId } = await params;
  if (!z.uuid().safeParse(partId).success) return new Response("Not found", { status: 404 });
  const part = await getPartRedirect(partId);
  const url = part ? normalizePartUrl(part.url) : null;
  if (!part || !url?.ok) return new Response("Not found", { status: 404 });

  try {
    const visitorId = parseVisitorId(request.cookies.get(VISITOR_COOKIE)?.value);
    if (visitorId && mayRecordClick(visitorId)) {
      await recordPartClick({ seriesId: part.seriesId, partId: part.id, visitorId });
    }
  } catch (error) {
    console.error("analytics: part_click failed", error);
  }
  return NextResponse.redirect(url.value.url, 302);
}
