import { describe, expect, it } from "vitest";
import { normalizePartUrl } from "./part-url";

const ok = (input: string) => {
  const r = normalizePartUrl(input);
  if (!r.ok) throw new Error(`expected ok for ${input}: ${r.error.code}`);
  return r.value;
};

describe("normalizePartUrl", () => {
  it("canonicalises Instagram and strips tracking", () => {
    expect(ok("https://instagram.com/reel/ABC123xyz/?igshid=zzz&utm_source=ig")).toEqual({
      platform: "instagram",
      url: "https://www.instagram.com/reel/ABC123xyz/",
    });
    expect(ok("instagram.com/pallet.the.robot/reel/AbC_d-1?fbclid=1").url).toBe(
      "https://www.instagram.com/pallet.the.robot/reel/AbC_d-1/",
    );
  });

  it("accepts TikTok videos and strips tracking", () => {
    expect(
      ok(
        "https://www.tiktok.com/@nana.says/video/7234567890123456789?is_from_webapp=1&utm_medium=x",
      ),
    ).toEqual({
      platform: "tiktok",
      url: "https://www.tiktok.com/@nana.says/video/7234567890123456789",
    });
  });

  it("flags vm.tiktok.com for server-side resolve", () => {
    expect(ok("https://vm.tiktok.com/ZMabc123/")).toMatchObject({
      platform: "tiktok",
      needsResolve: true,
    });
  });

  it("canonicalises YouTube forms", () => {
    expect(ok("https://youtu.be/dQw4w9WgXcQ?si=track").url).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(ok("https://m.youtube.com/shorts/abcDEF12345?si=x").url).toBe(
      "https://www.youtube.com/shorts/abcDEF12345",
    );
    expect(
      ok("https://www.youtube.com/watch?v=dQw4w9WgXcQ&utm_source=a&feature=share&t=42").url,
    ).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42");
  });

  it.each([
    "https://example.com/video/1",
    "https://evil.com/?u=https://instagram.com/reel/abc/",
    "https://instagram.com.evil.com/reel/abc/",
    "https://notinstagram.com/reel/abc/",
    "javascript:alert(1)",
    "ftp://instagram.com/reel/abc/",
    "https://user:pw@instagram.com/reel/abc/",
    "https://instagram.com:8443/reel/abc/",
  ])("rejects disallowed %s", (u) => {
    const r = normalizePartUrl(u);
    expect(r.ok).toBe(false);
  });

  it("rejects allowed hosts that aren't a specific video", () => {
    for (const u of [
      "https://www.instagram.com/pallet.the.robot/",
      "https://www.tiktok.com/@nana",
      "https://www.youtube.com/@channel",
      "https://www.youtube.com/watch",
    ]) {
      const r = normalizePartUrl(u);
      expect(!r.ok && r.error.code).toBe("PART_URL_INVALID");
    }
  });

  it("rejects empty and garbage", () => {
    expect(normalizePartUrl("   ").ok).toBe(false);
    expect(normalizePartUrl("not a url at all").ok).toBe(false);
  });
});
