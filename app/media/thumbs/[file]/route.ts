import { getEnv } from "@/src/server/env";
import { MEDIA_FILE } from "@/src/lib/media";

export const dynamic = "force-dynamic";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const SAFE_HEADERS = {
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; sandbox",
};

function missing() {
  return new Response("Not found", {
    status: 404,
    headers: { "cache-control": "public, max-age=10", ...SAFE_HEADERS },
  });
}

/**
 * Streams one stored cover from the bucket through this domain. Only content-addressed names
 * (thumbs/<40 hex>.<ext>) are served, only image types are passed on, and nothing else about the
 * bucket is reachable from here.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const base = getEnv().S3_PUBLIC_URL?.replace(/\/+$/, "");
  if (!base || !MEDIA_FILE.test(file)) return missing();

  let upstream: Response;
  try {
    upstream = await fetch(`${base}/thumbs/${file}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    console.error("media fetch failed", error);
    return new Response("Bad gateway", { status: 502, headers: { "cache-control": "no-store" } });
  }
  if (upstream.status === 404 || upstream.status === 403) return missing();
  const type = upstream.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!upstream.ok || !upstream.body || !IMAGE_TYPES.has(type)) {
    console.error("media upstream refused", upstream.status, type);
    return new Response("Bad gateway", { status: 502, headers: { "cache-control": "no-store" } });
  }

  const headers = new Headers({
    "content-type": type,
    // Same bytes always mean the same name, so browsers and Cloudflare may keep it a day.
    "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
    ...SAFE_HEADERS,
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("content-length", length);
  return new Response(upstream.body, { status: 200, headers });
}
