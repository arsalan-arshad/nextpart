import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchPreview } from "@/src/modules/oembed";
import { normalizePartUrl } from "@/src/modules/series";
import { auth } from "@/src/server/auth";
import { getEnv } from "@/src/server/env";
import { rateLimit } from "@/src/server/rate-limit";

export const dynamic = "force-dynamic";

const body = z.object({ url: z.string().min(1).max(2000) });

/** Preview a pasted URL. Creator-only, rate limited, never required to save a part. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { code: "UNAUTHENTICATED", message: "Sign in first." },
      { status: 401 },
    );
  }
  if (!rateLimit(`oembed:${session.user.id}`, 20, 60_000)) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Too many previews. Wait a minute." },
      { status: 429 },
    );
  }

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ code: "BAD_REQUEST", message: "Send a url." }, { status: 400 });
  }
  const url = normalizePartUrl(parsed.data.url);
  if (!url.ok) {
    return NextResponse.json({ code: url.error.code, message: url.error.message }, { status: 422 });
  }

  const preview = await fetchPreview(url.value.platform, url.value.url, {
    fetch,
    instagramToken: getEnv().INSTAGRAM_OEMBED_TOKEN,
  });
  return NextResponse.json({ platform: url.value.platform, url: url.value.url, preview });
}
