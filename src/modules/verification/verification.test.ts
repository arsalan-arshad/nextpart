import { randomInt } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateVerifyCode, normalizeProfileUrl } from "./index";

describe("normalizeProfileUrl", () => {
  it("accepts profile links and strips tracking", () => {
    expect(normalizeProfileUrl("https://www.instagram.com/pallet.the.robot/?igsh=abc")).toEqual({
      platform: "instagram",
      url: "https://www.instagram.com/pallet.the.robot/",
      username: "pallet.the.robot",
    });
    expect(normalizeProfileUrl("https://tiktok.com/@nanadotsays?lang=en")?.url).toBe(
      "https://www.tiktok.com/@nanadotsays",
    );
    expect(normalizeProfileUrl("https://m.youtube.com/@pallet")?.platform).toBe("youtube");
  });
  it("rejects posts, other hosts and plain http", () => {
    expect(normalizeProfileUrl("https://www.instagram.com/reel/DgPftzXMLrr/")).toBeNull();
    expect(normalizeProfileUrl("https://www.instagram.com/p/abc/")).toBeNull();
    expect(normalizeProfileUrl("https://www.tiktok.com/@a/video/1")).toBeNull();
    expect(normalizeProfileUrl("https://example.com/@a")).toBeNull();
    expect(normalizeProfileUrl("http://www.instagram.com/someone/")).toBeNull();
    expect(normalizeProfileUrl("nope")).toBeNull();
  });
});

describe("generateVerifyCode", () => {
  it("looks like nextpart-xxxxxx", () => {
    expect(generateVerifyCode((n) => randomInt(n))).toMatch(/^nextpart-[a-z2-9]{6}$/);
  });
});
