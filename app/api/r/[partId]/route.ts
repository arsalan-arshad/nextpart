import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizePartUrl } from "@/src/modules/series";
import { getPartRedirect } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

/**
 * Outbound redirect to the creator's own video URL. Only resolves parts of a
 * published series; the stored URL is re-checked against the host allowlist so
 * this can never become an open redirect. Click tracking is added in prompt 07.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ partId: string }> }) {
  const { partId } = await params;
  if (!z.uuid().safeParse(partId).success) return new Response("Not found", { status: 404 });
  const part = await getPartRedirect(partId);
  const url = part ? normalizePartUrl(part.url) : null;
  if (!part || !url?.ok) return new Response("Not found", { status: 404 });
  return NextResponse.redirect(url.value.url, 302);
}
