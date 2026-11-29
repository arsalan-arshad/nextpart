import jsQR from "jsqr";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { buildQr } from "./qr";

describe("buildQr", () => {
  it("produces an SVG and a PNG that decodes back to the exact URL", async () => {
    const url = "https://np.example.test/abc23456";
    const { svg, pngDataUrl } = await buildQr(url);
    expect(svg.startsWith("<svg")).toBe(true);

    const png = PNG.sync.read(Buffer.from(pngDataUrl.split(",")[1] ?? "", "base64"));
    const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    expect(decoded?.data).toBe(url);
  });
});
