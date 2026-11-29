import { describe, expect, it } from "vitest";
import { sniffImageType } from "./index";

const bytes = (...n: number[]) => new Uint8Array(n);

describe("sniffImageType", () => {
  it("recognises JPEG, PNG and WebP by content", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe(
      "image/png",
    );
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
  });
  it("rejects scripts, SVG, GIF and truncated data", () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    expect(sniffImageType(enc("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(sniffImageType(enc("<script>alert(1)</script>"))).toBeNull();
    expect(sniffImageType(enc("GIF89a\0\0\0\0\0\0"))).toBeNull();
    expect(sniffImageType(bytes(0xff, 0xd8))).toBeNull();
    expect(sniffImageType(bytes())).toBeNull();
  });
});
