import { NextResponse } from "next/server";
import sharp from "sharp";
import {
  describeUnsupported,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_PIXELS,
  sniffImageType,
  uploadMessages,
} from "@/src/modules/media";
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
  if (!session?.user?.id) return fail(401, "UNAUTHENTICATED", uploadMessages.signedOut);
  if (!storageConfigured()) {
    return fail(503, "STORAGE_OFF", uploadMessages.storageOff);
  }
  if (!rateLimit(`upload:${session.user.id}`, 30, 60 * 60_000)) {
    return fail(429, "RATE_LIMITED", uploadMessages.rateLimited);
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) {
    return fail(413, "TOO_LARGE", uploadMessages.tooLarge(declared));
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "BAD_REQUEST", uploadMessages.noFile);
  if (file.size === 0) return fail(400, "EMPTY", uploadMessages.empty);
  if (file.size > MAX_UPLOAD_BYTES) return fail(413, "TOO_LARGE", uploadMessages.tooLarge(file.size));

  const input = Buffer.from(await file.arrayBuffer());
  if (!sniffImageType(input)) {
    return fail(415, "BAD_TYPE", uploadMessages.wrongType(describeUnsupported(input)));
  }

  // Read the size from the header first, so the message can say exactly what is too big.
  try {
    const { width, height } = await sharp(input, { limitInputPixels: false }).metadata();
    if (width && height && width * height > MAX_UPLOAD_PIXELS) {
      return fail(422, "TOO_MANY_PIXELS", uploadMessages.tooManyPixels(width, height));
    }
  } catch {
    return fail(422, "BAD_IMAGE", uploadMessages.unreadable);
  }

  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: MAX_UPLOAD_PIXELS })
      .rotate()
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return fail(422, "BAD_IMAGE", uploadMessages.unreadable);
  }

  const url = await storeUploadedImage({ bytes: output, type: "image/webp" });
  if (!url) return fail(502, "STORAGE_FAILED", uploadMessages.storageFailed);
  return NextResponse.json({ url });
}
