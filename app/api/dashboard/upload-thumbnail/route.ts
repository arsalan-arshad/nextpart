import { NextResponse } from "next/server";
import convertHeic from "heic-convert";
import sharp from "sharp";
import {
  describeUnsupported,
  heicDimensions,
  isHeic,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_PIXELS,
  sniffImageType,
  uploadMessages,
} from "@/src/modules/media";
import { auth } from "@/src/server/auth";
import { discardReplacedUpload, trackUpload } from "@/src/server/image-uploads";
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

  let input: Buffer = Buffer.from(await file.arrayBuffer());
  // iPhone photos are often HEIC: convert to JPEG first, then handle like any other image.
  if (isHeic(input)) {
    const dims = heicDimensions(input);
    if (dims && dims.width * dims.height > MAX_UPLOAD_PIXELS) {
      return fail(422, "TOO_MANY_PIXELS", uploadMessages.tooManyPixels(dims.width, dims.height));
    }
    try {
      const jpeg = await Promise.race([
        convertHeic({ buffer: new Uint8Array(input), format: "JPEG", quality: 0.9 }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 25_000)),
      ]);
      input = Buffer.from(jpeg);
    } catch (error) {
      console.error("heic conversion failed", error);
      return fail(422, "HEIC_FAILED", uploadMessages.heicFailed);
    }
  }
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

  // Remember the upload; if this replaces one the creator uploaded a moment ago, remove that one.
  try {
    await trackUpload(session.user.id, url);
  } catch (error) {
    console.error("tracking upload failed", error);
  }
  const replaces = form?.get("replaces");
  if (typeof replaces === "string" && replaces) {
    await discardReplacedUpload(session.user.id, replaces, url);
  }
  return NextResponse.json({ url });
}
