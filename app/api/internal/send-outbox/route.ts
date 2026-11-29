import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getEnv } from "@/src/server/env";
import { processOutbox } from "@/src/server/follow-service";

export const dynamic = "force-dynamic";

function authorised(request: Request, secret: string): boolean {
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Called by a Railway cron with `Authorization: Bearer $INTERNAL_CRON_SECRET`. */
async function handle(request: Request) {
  const secret = getEnv().INTERNAL_CRON_SECRET;
  if (!secret) return new Response("Not found", { status: 404 }); // disabled until configured
  if (!authorised(request, secret)) return new Response("Unauthorized", { status: 401 });
  return NextResponse.json(await processOutbox());
}

export const GET = handle;
export const POST = handle;
