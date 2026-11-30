import sharp from "sharp";
import { fetchImage } from "@/src/server/safe-fetch";

/**
 * Turn a fetched image into a data URL the OG card renderer (Satori) can draw. Satori only
 * reads jpeg, png and gif, but our own stored covers are webp, so anything else is re-encoded
 * to jpeg at twice the card's 300x500 slot. Returns null if the bytes are not a real image.
 */
export async function toEmbeddable(img: { bytes: Buffer; type: string }): Promise<string | null> {
  if (["image/jpeg", "image/png", "image/gif"].includes(img.type)) {
    return `data:${img.type};base64,${img.bytes.toString("base64")}`;
  }
  try {
    const jpeg = await sharp(img.bytes)
      .resize(600, 1000, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function embeddable(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  const img = await fetchImage(url, { maxBytes: 1_500_000, timeoutMs: 3000 });
  return img ? toEmbeddable(img) : null;
}
