import { NextResponse } from "next/server";
import sharp from "sharp";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, sniffImageType } from "@/src/modules/media";
import { auth } from "@/src/server/auth";
import { rateLimit } from "@/src/server/rate-limit";
import { storageConfigured, storeUploadedImage } from "@/src/server/thumb-cache";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ code, message }, { status });

/**
 * Creator uploads a thumbnail (used for Instagram parts, whose oEmbed has no image).
 * The file is checked by its bytes, re-encoded (strips location and camera data, fixes
 * rotation, caps the size) and stored in our bucket. Only the permanent link is returned.
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return fail(401, "UNAUTHENTICATED", "Sign in first.");
  if (!storageConfigured()) {
    return fail(503, "STORAGE_OFF", "Uploads are not set up yet. Paste an image link instead.");
  }
  if (!rateLimit(`upload:${session.user.id}`, 30, 60 * 60_000)) {
    return fail(429, "RATE_LIMITED", "Too many uploads. Try again in an hour.");
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) {
    return fail(413, "TOO_LARGE", `That image is over ${MAX_UPLOAD_MB} MB. Choose a smaller one.`);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "BAD_REQUEST", "Choose an image to upload.");
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return fail(413, "TOO_LARGE", `That image is over ${MAX_UPLOAD_MB} MB. Choose a smaller one.`);
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (!sniffImageType(input)) {
    return fail(415, "BAD_TYPE", "Use a JPEG, PNG or WebP image.");
  }

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return fail(422, "BAD_IMAGE", "That file could not be read as an image.");
  }

  const url = await storeUploadedImage({ bytes: output, type: "image/webp" });
  if (!url) return fail(502, "STORAGE_FAILED", "Saving the image failed. Try again.");
  return NextResponse.json({ url });
}
