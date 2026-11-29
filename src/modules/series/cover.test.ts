import { describe, expect, it } from "vitest";
import { looksLikeImageUrl, pickCover } from "./cover";

describe("looksLikeImageUrl", () => {
  it("rejects post pages", () => {
    expect(looksLikeImageUrl("https://www.instagram.com/reel/DgPftzXMLrr/?utm_source=ig_web")).toBe(
      false,
    );
    expect(looksLikeImageUrl("https://www.tiktok.com/@a/video/1")).toBe(false);
    expect(looksLikeImageUrl("https://youtu.be/abc")).toBe(false);
    expect(looksLikeImageUrl("http://example.com/a.jpg")).toBe(false);
    expect(looksLikeImageUrl("not a url")).toBe(false);
    expect(looksLikeImageUrl(null)).toBe(false);
  });
  it("accepts image and CDN hosts", () => {
    expect(looksLikeImageUrl("https://scontent.cdninstagram.com/v/a.jpg")).toBe(true);
    expect(looksLikeImageUrl("https://i.ytimg.com/vi/x/hqdefault.jpg")).toBe(true);
    expect(looksLikeImageUrl("https://example.com/cover.png")).toBe(true);
  });
});

describe("pickCover", () => {
  it("falls back to the first thumbnail, then null", () => {
    expect(pickCover("https://www.instagram.com/reel/x/", "https://i.ytimg.com/a.jpg")).toBe(
      "https://i.ytimg.com/a.jpg",
    );
    expect(pickCover(null, null)).toBeNull();
    expect(pickCover("https://example.com/c.jpg", "https://i.ytimg.com/a.jpg")).toBe(
      "https://example.com/c.jpg",
    );
  });
});
