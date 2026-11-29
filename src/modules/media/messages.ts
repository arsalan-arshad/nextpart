import { MAX_UPLOAD_MB } from "./image-type";

/** Pixel cap for the decoder (width x height). Bigger images are refused before decoding. */
export const MAX_UPLOAD_PIXELS = 40_000_000;

const ASCII = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...Array.from(b.subarray(from, to)));

/** A friendly name for common file kinds we do not accept, from the file's first bytes. */
export function describeUnsupported(b: Uint8Array): string | null {
  if (b.length >= 6 && /^GIF8[79]a$/.test(ASCII(b, 0, 6))) return "a GIF";
  if (b.length >= 12 && ASCII(b, 4, 8) === "ftyp") {
    const brand = ASCII(b, 8, 12).toLowerCase();
    if (brand.startsWith("avif") || brand.startsWith("avis")) return "an AVIF image";
  }
  if (b.length >= 5 && ASCII(b, 0, 5) === "%PDF-") return "a PDF";
  if (b.length >= 2 && ASCII(b, 0, 2) === "BM") return "a BMP image";
  if (b.length >= 4 && (ASCII(b, 0, 4) === "II*\0" || ASCII(b, 0, 4) === "MM\0*")) {
    return "a TIFF image";
  }
  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) {
    return "a ZIP or Office file";
  }
  const head = ASCII(b, 0, Math.min(b.length, 512)).trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) {
    return "an SVG";
  }
  if (head.startsWith("<!doctype html") || head.startsWith("<html") || head.startsWith("<script")) {
    return "a web page, not an image";
  }
  return null;
}

export const uploadMessages = {
  empty: "That file is empty (0 bytes). Choose the image again.",
  noFile: "No file was received. Choose an image to upload.",
  tooLarge: (bytes?: number) =>
    `That image is ${bytes ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `over ${MAX_UPLOAD_MB} MB`}, ` +
    `and the limit is ${MAX_UPLOAD_MB} MB. Choose a smaller image or save it at a lower quality.`,
  wrongType: (kind: string | null) =>
    kind
      ? `That file is ${kind}, which isn't supported. Use a JPEG, PNG or WebP image.`
      : "That file isn't a JPEG, PNG or WebP image. Its contents don't match an image we accept, even if the name ends in .jpg or .png. Save or export it as JPEG, PNG or WebP and try again.",
  tooManyPixels: (w: number, h: number) =>
    `That image is ${w} × ${h} pixels (${Math.round((w * h) / 1_000_000)} megapixels), which is too large to process. Resize it to under ${MAX_UPLOAD_PIXELS / 1_000_000} megapixels and try again.`,
  heicFailed:
    "This HEIC photo couldn't be converted. Open it in Photos and export or share it as JPEG, then upload that.",
  unreadable:
    "This image looks damaged or incomplete, so it couldn't be read. Try opening and re-saving it as a JPEG or PNG, then upload that.",
  storageOff: "Uploads aren't set up on this site yet. Paste an image link instead.",
  rateLimited: "You've reached the limit of 30 uploads per hour. Try again in an hour.",
  signedOut: "Your session has expired. Sign in again, then retry the upload.",
  storageFailed: "The image was fine, but saving it failed on our side. Try again in a moment.",
  network: "The upload didn't reach the server. Check your connection and try again.",
  generic: "The upload failed. Try again, or paste an image link instead.",
};

/** Message for a failed response when the server didn't send one (for example a proxy error page). */
export function messageForStatus(status: number): string {
  if (status === 401) return uploadMessages.signedOut;
  if (status === 413) return uploadMessages.tooLarge();
  if (status === 429) return uploadMessages.rateLimited;
  return uploadMessages.generic;
}
