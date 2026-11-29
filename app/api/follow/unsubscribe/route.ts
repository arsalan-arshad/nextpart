import { NextResponse } from "next/server";
import { appOrigin } from "@/src/config/brand";
import { followSecret } from "@/src/server/follow-service";
import { unsubscribeFollow } from "@/src/server/follow-repository";

export const dynamic = "force-dynamic";

/** Plain GET link in every follow email; no login. Safe to repeat. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const ok = await unsubscribeFollow(token, followSecret());
  return NextResponse.redirect(
    `${appOrigin()}/follow/unsubscribed?status=${ok ? "ok" : "invalid"}`,
    303,
  );
}
