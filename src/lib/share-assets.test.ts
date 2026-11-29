import { describe, expect, it } from "vitest";
import { defaultCaption, stickerSvg } from "./share-assets";

describe("share assets", () => {
  it("builds a short caption with the short URL", () => {
    const c = defaultCaption("https://np.example.test/abc23456");
    expect(c).toBe("All parts, in order: https://np.example.test/abc23456");
    expect(c.length).toBeLessThan(150);
  });
  it("renders a sticker with and without the URL", () => {
    expect(stickerSvg()).toContain("Next part →");
    expect(stickerSvg()).not.toContain("np.example.test");
    expect(stickerSvg({ url: "https://np.example.test/abc23456" })).toContain(
      "np.example.test/abc23456",
    );
  });
  it("escapes markup in labels and URLs", () => {
    const svg = stickerSvg({ label: "<b>&", url: 'https://x.test/"><script>' });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;b&gt;&amp;");
  });
});
