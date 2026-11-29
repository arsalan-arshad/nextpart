/** True when the bytes are an iPhone-style HEIC/HEIF image (by the "ftyp" brand, not the filename). */
export function isHeic(b: Uint8Array): boolean {
  if (b.length < 12) return false;
  const tag = String.fromCharCode(b[4]!, b[5]!, b[6]!, b[7]!);
  if (tag !== "ftyp") return false;
  const brand = String.fromCharCode(b[8]!, b[9]!, b[10]!, b[11]!).toLowerCase();
  return /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(brand);
}

/**
 * Width and height of a HEIC image from its first "ispe" box, without decoding it. Used to refuse
 * huge images before the (memory hungry) conversion. Returns null when not found.
 */
export function heicDimensions(b: Uint8Array): { width: number; height: number } | null {
  const limit = Math.min(b.length - 12, 64 * 1024);
  for (let i = 4; i < limit; i++) {
    if (b[i] === 0x69 && b[i + 1] === 0x73 && b[i + 2] === 0x70 && b[i + 3] === 0x65) {
      // "ispe": 4 bytes version/flags, then width and height as 32-bit big-endian numbers.
      const at = i + 8;
      const u32 = (o: number) =>
        ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
      const width = u32(at);
      const height = u32(at + 4);
      return width > 0 && height > 0 ? { width, height } : null;
    }
  }
  return null;
}
