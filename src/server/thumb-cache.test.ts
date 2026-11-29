import { describe, expect, it, vi } from "vitest";
import { createThumbCache } from "./thumb-cache";

const png = { bytes: Buffer.from("fake-png"), type: "image/png" };

describe("thumbnail cache", () => {
  it("stores the image under a content hash and returns the public URL", async () => {
    const put = vi.fn(async () => {});
    const cache = createThumbCache({
      publicUrl: "https://img.example.com/",
      put,
      fetchImage: async () => png,
    });
    const a = await cache("https://cdn.example.net/t.png");
    const b = await cache("https://other.example.net/same.png");
    expect(a).toMatch(/^https:\/\/img\.example\.com\/thumbs\/[0-9a-f]{40}\.png$/);
    expect(a).toBe(b);
    expect(put).toHaveBeenCalledTimes(2);
  });
  it("falls back to the original URL when fetching or storing fails", async () => {
    const original = "https://cdn.example.net/t.png";
    expect(
      await createThumbCache({
        publicUrl: "https://i.x",
        put: async () => {},
        fetchImage: async () => null,
      })(original),
    ).toBe(original);
    const failing = createThumbCache({
      publicUrl: "https://i.x",
      put: async () => {
        throw new Error("down");
      },
      fetchImage: async () => png,
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await failing(original)).toBe(original);
  });
  it("leaves our own URLs and nulls alone", async () => {
    const put = vi.fn();
    const cache = createThumbCache({ publicUrl: "https://i.x", put, fetchImage: async () => png });
    expect(await cache("https://i.x/thumbs/a.png")).toBe("https://i.x/thumbs/a.png");
    expect(await cache(null)).toBeNull();
    expect(put).not.toHaveBeenCalled();
  });
});

describe("thumbKey", () => {
  it("is content-addressed and keeps the extension", async () => {
    const { thumbKey } = await import("./thumb-cache");
    const a = thumbKey({ bytes: Buffer.from("same"), type: "image/webp" });
    expect(a).toBe(thumbKey({ bytes: Buffer.from("same"), type: "image/webp" }));
    expect(a).toMatch(/^thumbs\/[0-9a-f]{40}\.webp$/);
    expect(a).not.toBe(thumbKey({ bytes: Buffer.from("other"), type: "image/webp" }));
  });
});
