import { describe, expect, it } from "vitest";
import { describeUnsupported, messageForStatus, sniffImageType, uploadMessages } from "./index";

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

describe("upload messages", () => {
  const enc = (s: string) => new TextEncoder().encode(s);
  it("names what an unsupported file is", () => {
    expect(describeUnsupported(enc("GIF89a\0\0\0\0\0\0"))).toBe("a GIF");
    expect(describeUnsupported(enc("\0\0\0\x18ftypheic\0\0\0\0"))).toBe("a HEIC/HEIF photo");
    expect(describeUnsupported(enc("%PDF-1.7"))).toBe("a PDF");
    expect(describeUnsupported(enc("<?xml version='1.0'?><svg/>"))).toBe("an SVG");
    expect(describeUnsupported(enc("<script>x</script>"))).toBe("a web page, not an image");
    expect(describeUnsupported(enc("random text"))).toBeNull();
  });
  it("explains each failure with the reason and what to do", () => {
    expect(uploadMessages.tooLarge(8.4 * 1024 * 1024)).toMatch(/8\.4 MB.*limit is 6 MB/);
    expect(uploadMessages.wrongType("a GIF")).toMatch(/GIF.*JPEG, PNG or WebP/);
    expect(uploadMessages.wrongType(null)).toMatch(/even if the name ends in \.jpg/);
    expect(uploadMessages.tooManyPixels(10000, 8000)).toMatch(/10000 × 8000.*80 megapixels/);
    expect(messageForStatus(413)).toMatch(/6 MB/);
    expect(messageForStatus(401)).toMatch(/Sign in/);
  });
});
