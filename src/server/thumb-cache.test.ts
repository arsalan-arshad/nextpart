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

describe("ownedKey", () => {
  const base = "https://img.example.com/";
  const key = `thumbs/${"a".repeat(40)}.webp`;
  it("returns the key for our own image links only", async () => {
    const { ownedKey } = await import("./thumb-cache");
    expect(ownedKey(`https://img.example.com/${key}`, base)).toBe(key);
    expect(ownedKey(`https://evil.example.com/${key}`, base)).toBeNull();
    expect(ownedKey("https://img.example.com/other/file.webp", base)).toBeNull();
    expect(ownedKey("https://img.example.com/thumbs/../secret.webp", base)).toBeNull();
    expect(ownedKey(null, base)).toBeNull();
    expect(ownedKey(`https://img.example.com/${key}`, undefined)).toBeNull();
  });
});

describe("purgeEdgeCache", () => {
  it("does nothing without Cloudflare settings", async () => {
    const { purgeEdgeCache } = await import("./thumb-cache");
    const spy = vi.spyOn(globalThis, "fetch");
    expect(await purgeEdgeCache("https://i.x/thumbs/a.webp")).toBe(false);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("posts the URL to the zone purge endpoint", async () => {
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "zone1");
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "tok");
    vi.resetModules();
    const { purgeEdgeCache } = await import("./thumb-cache");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await purgeEdgeCache("https://i.x/thumbs/a.webp")).toBe(true);
    const [url, init] = spy.mock.calls[0]!;
    expect(String(url)).toContain("/zones/zone1/purge_cache");
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ files: ["https://i.x/thumbs/a.webp"] });
    spy.mockRestore();
    vi.unstubAllEnvs();
  });
});

describe("storing an upload", () => {
  it("clears Cloudflare's cached copy of the link, so a re-upload of a deleted image works", async () => {
    // Deleting an image and uploading the very same file again reuses the same link. If anyone
    // asked for that link in between, the edge cached the 404 and would keep serving it.
    vi.stubEnv("S3_ENDPOINT", "https://s3.example");
    vi.stubEnv("S3_BUCKET", "b");
    vi.stubEnv("S3_ACCESS_KEY_ID", "k");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "s");
    vi.stubEnv("S3_PUBLIC_URL", "https://media.example");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "zone1");
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "tok");
    vi.resetModules();
    const { storeUploadedImage } = await import("./thumb-cache");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    const url = await storeUploadedImage({ bytes: Buffer.from("img"), type: "image/webp" });
    expect(url).toMatch(/^https:\/\/media\.example\/thumbs\/[0-9a-f]{40}\.webp$/);
    const first = spy.mock.calls[0]![0];
    expect(first instanceof Request ? first.method : (spy.mock.calls[0]![1] as RequestInit).method).toBe("PUT");
    const purge = spy.mock.calls.find(([u]) => String(u).includes("/zones/zone1/purge_cache"));
    expect(purge).toBeTruthy();
    expect(JSON.parse(String((purge![1] as RequestInit).body))).toEqual({ files: [url] });
    spy.mockRestore();
    vi.unstubAllEnvs();
  });
});

describe("storing an upload when storage hiccups", () => {
  const setup = async () => {
    vi.stubEnv("S3_ENDPOINT", "https://s3.example");
    vi.stubEnv("S3_BUCKET", "b");
    vi.stubEnv("S3_ACCESS_KEY_ID", "k");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "s");
    vi.stubEnv("S3_PUBLIC_URL", "https://media.example");
    vi.resetModules();
    return (await import("./thumb-cache")).storeUploadedImage;
  };

  it("retries once after a 5xx and succeeds", async () => {
    const store = await setup();
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValue(new Response("", { status: 200 }));
    const url = await store({ bytes: Buffer.from("img"), type: "image/webp" });
    expect(url).toMatch(/^https:\/\/media\.example\/thumbs\//);
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
    vi.unstubAllEnvs();
  });

  it("does not retry a 403, and reports failure", async () => {
    const store = await setup();
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 403 }));
    expect(await store({ bytes: Buffer.from("img"), type: "image/webp" })).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
    vi.unstubAllEnvs();
  });
});
