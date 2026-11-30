import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { toEmbeddable } from "./embed";

describe("toEmbeddable", () => {
  it("re-encodes webp (what our own covers are stored as) to a jpeg data URL", async () => {
    const webp = await sharp({
      create: { width: 40, height: 60, channels: 3, background: "#cc5500" },
    })
      .webp()
      .toBuffer();
    const url = await toEmbeddable({ bytes: webp, type: "image/webp" });
    expect(url).toMatch(/^data:image\/jpeg;base64,/);
  });

  it("passes jpeg and png through unchanged", async () => {
    const png = await sharp({
      create: { width: 4, height: 4, channels: 3, background: "#fff" },
    })
      .png()
      .toBuffer();
    const url = await toEmbeddable({ bytes: png, type: "image/png" });
    expect(url).toBe(`data:image/png;base64,${png.toString("base64")}`);
  });

  it("returns null for bytes that are not an image", async () => {
    expect(await toEmbeddable({ bytes: Buffer.from("nope"), type: "image/webp" })).toBeNull();
  });
});
