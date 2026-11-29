import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getEnv } from "@/src/server/env";
import { processOutbox } from "@/src/server/follow-service";
import { sweepOrphanUploads } from "@/src/server/image-uploads";

export const dynamic = "force-dynamic";

function authorised(request: Request, secret: string): boolean {
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

let lastSweep = 0;

/** Once an hour (this runs every few minutes), delete uploads nobody saved. Never blocks the outbox. */
async function maybeSweep(): Promise<number | undefined> {
  if (Date.now() - lastSweep < 3_600_000) return undefined;
  lastSweep = Date.now();
  try {
    return await sweepOrphanUploads();
  } catch (error) {
    console.error("upload sweep failed", error);
    return undefined;
  }
}

/** Called by a Railway cron with `Authorization: Bearer $INTERNAL_CRON_SECRET`. */
async function handle(request: Request) {
  const secret = getEnv().INTERNAL_CRON_SECRET;
  if (!secret) return new Response("Not found", { status: 404 }); // disabled until configured
  if (!authorised(request, secret)) return new Response("Unauthorized", { status: 401 });
  const outbox = await processOutbox();
  const swept = await maybeSweep();
  return NextResponse.json(swept === undefined ? outbox : { ...outbox, sweptUploads: swept });
}

export const GET = handle;
export const POST = handle;
