import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/src/server/env", () => ({
  getEnv: () => ({ S3_PUBLIC_URL: "https://media.example.test/" }),
}));

import { GET } from "@/app/media/thumbs/[file]/route";

const SHA = "54e77b44c5dc451d09b27e37534e8565b353413c";
const call = (file: string) =>
  GET(new Request("https://app.test/media/thumbs/x"), { params: Promise.resolve({ file }) });

describe("GET /media/thumbs/[file]", () => {
  const fetchMock = vi.fn();
  beforeEach(() => vi.stubGlobal("fetch", fetchMock));
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("streams a stored image with safe headers", async () => {
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "image/webp", "content-length": "3" },
      }),
    );
    const res = await call(`${SHA}.webp`);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`https://media.example.test/thumbs/${SHA}.webp`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toContain("max-age=86400");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("rejects names that are not content-addressed without calling the bucket", async () => {
    for (const f of ["../secret", "a.webp", `${SHA}.svg`]) {
      expect((await call(f)).status).toBe(404);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps a missing object to a short-cached 404", async () => {
    fetchMock.mockResolvedValue(new Response("nope", { status: 404 }));
    const res = await call(`${SHA}.png`);
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toContain("max-age=10");
  });

  it("does not pass on non-image content or a failing bucket", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }),
    );
    expect((await call(`${SHA}.png`)).status).toBe(502);
    fetchMock.mockRejectedValueOnce(new Error("down"));
    const res = await call(`${SHA}.png`);
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
