import { after, NextResponse } from "next/server";
import { appOrigin } from "@/src/config/brand";
import { requestFollow } from "@/src/server/follow-service";
import { rateLimit } from "@/src/server/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Start a follow (double opt-in). Works as a plain HTML form post (303 back to the page)
 * and as JSON. The IP is used only as an in-memory rate-limit key and is never stored.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ handle: string; slug: string }> },
) {
  const { handle, slug } = await params;
  const wantsJson = (request.headers.get("content-type") ?? "").includes("application/json");
  const body: Record<string, unknown> = wantsJson
    ? ((await request.json().catch(() => ({}))) as Record<string, unknown>)
    : Object.fromEntries(await request.formData().catch(() => new FormData()));

  const ip =
    (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]?.trim() ?? "unknown";
  const back = (state: string) =>
    wantsJson
      ? NextResponse.json(
          { status: state },
          { status: state === "sent" ? 200 : state === "limited" ? 429 : 422 },
        )
      : NextResponse.redirect(`${appOrigin()}/@${handle}/${slug}?follow=${state}#follow`, 303);

  if (!rateLimit(`follow-ip:${ip}`, 10, 3_600_000)) return back("limited");
  if (typeof body.website === "string" && body.website !== "") return back("sent"); // honeypot

  const result = await requestFollow({
    handle: decodeURIComponent(handle),
    slug,
    email: body.email,
  });
  if (result.ok) {
    after(result.deliver); // reply immediately: same timing for new, pending and confirmed
    return back("sent");
  }
  if (result.code === "SERIES_NOT_FOUND") return new Response("Not found", { status: 404 });
  return back("invalid");
}
