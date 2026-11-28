import { afterEach, describe, expect, it, vi } from "vitest";
import { appOrigin, brand, profileUrl, seriesUrl, shortOrigin, shortUrl } from "@/src/config/brand";
import { buildSeriesUrl, buildShortUrl } from "@/src/lib/urls";

afterEach(() => vi.unstubAllEnvs());

describe("brand", () => {
  it("has a product name", () => {
    expect(brand.name).toBe("NextPart");
  });

  it("builds canonical URLs from env without trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.test/");
    vi.stubEnv("NEXT_PUBLIC_SHORT_URL", "https://s.example.test/");
    expect(appOrigin()).toBe("https://app.example.test");
    expect(shortOrigin()).toBe("https://s.example.test");
    expect(seriesUrl("pallet.the.robot", "winrar-saga")).toBe(
      "https://app.example.test/@pallet.the.robot/winrar-saga",
    );
    expect(profileUrl("nanadotsays")).toBe("https://app.example.test/@nanadotsays");
    expect(shortUrl("k7m2xq9")).toBe("https://s.example.test/k7m2xq9");
  });

  it("falls back to localhost when env is unset or empty", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SHORT_URL", "");
    expect(appOrigin()).toBe("http://localhost:3000");
    expect(shortOrigin()).toBe("http://localhost:3000");
  });
});

describe("url builders", () => {
  it("do not read env", () => {
    expect(buildSeriesUrl("https://x.test", "h", "s")).toBe("https://x.test/@h/s");
    expect(buildShortUrl("https://y.test/", "abc")).toBe("https://y.test/abc");
  });
});
