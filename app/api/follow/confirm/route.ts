import { NextResponse } from "next/server";
import { appOrigin } from "@/src/config/brand";
import { confirmFollow } from "@/src/server/follow-repository";

export const dynamic = "force-dynamic";

/** Plain GET link from the email, so it works without JavaScript. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const ok = await confirmFollow(token);
  return NextResponse.redirect(
    `${appOrigin()}/follow/confirm?status=${ok ? "ok" : "invalid"}`,
    303,
  );
}
