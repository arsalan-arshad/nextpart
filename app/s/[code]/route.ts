import { NextResponse } from "next/server";
import { seriesUrl } from "@/src/config/brand";
import { resolveShortCode } from "@/src/server/series-repository";

export const dynamic = "force-dynamic";

/** Short links only resolve to published series in this database (no open redirect). */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const target = /^[a-z0-9]{4,16}$/.test(code) ? await resolveShortCode(code) : null;
  if (!target) return new Response("Not found", { status: 404 });
  // Mark where the click came from: the QR code carries ?src=qr, plain short links are "short".
  const src = new URL(request.url).searchParams.get("src") === "qr" ? "qr" : "short";
  return NextResponse.redirect(`${seriesUrl(target.handle, target.slug)}?src=${src}`, 302);
}
