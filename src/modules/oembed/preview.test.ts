import { describe, expect, it, vi } from "vitest";
import tiktok from "./__fixtures__/tiktok.json";
import youtube from "./__fixtures__/youtube.json";
import { fetchPreview } from "./preview";

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

describe("fetchPreview", () => {
  it("maps YouTube oEmbed to title + thumbnail", async () => {
    const fetchMock = vi.fn<typeof fetch>(() => json(youtube));
    const r = await fetchPreview("youtube", "https://www.youtube.com/shorts/abcdef01", {
      fetch: fetchMock,
    });
    expect(r).toEqual({
      status: "fetched",
      title: "Fixture short",
      thumbnailUrl: youtube.thumbnail_url,
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("youtube.com/oembed");
  });

  it("maps TikTok oEmbed", async () => {
    const r = await fetchPreview("tiktok", "https://www.tiktok.com/@a/video/1", {
      fetch: () => json(tiktok),
    });
    expect(r).toMatchObject({ status: "fetched", title: "Fixture tiktok" });
  });

  it("does not call Instagram without a token", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const r = await fetchPreview("instagram", "https://www.instagram.com/reel/abc/", {
      fetch: fetchMock,
    });
    expect(r).toEqual({ status: "unavailable", reason: "no_token" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("tries Instagram when a token is set", async () => {
    const fetchMock = vi.fn<typeof fetch>(() => json({ title: "IG" }));
    const r = await fetchPreview("instagram", "https://www.instagram.com/reel/abc/", {
      fetch: fetchMock,
      instagramToken: "tok",
    });
    expect(r).toMatchObject({ status: "fetched", title: "IG", thumbnailUrl: null });
  });

  it("soft-fails on HTTP errors, bad JSON shape and network errors", async () => {
    const base = ["youtube", "https://www.youtube.com/shorts/abcdef01"] as const;
    expect(await fetchPreview(...base, { fetch: () => json({}, 404) })).toEqual({
      status: "unavailable",
      reason: "failed",
    });
    expect(await fetchPreview(...base, { fetch: () => json({ nothing: 1 }) })).toEqual({
      status: "unavailable",
      reason: "bad_response",
    });
    expect(await fetchPreview(...base, { fetch: () => Promise.reject(new Error("boom")) })).toEqual(
      {
        status: "unavailable",
        reason: "failed",
      },
    );
  });

  it("reports timeouts", async () => {
    const err = Object.assign(new Error("t"), { name: "TimeoutError" });
    const r = await fetchPreview("youtube", "https://www.youtube.com/shorts/abcdef01", {
      fetch: () => Promise.reject(err),
    });
    expect(r).toEqual({ status: "unavailable", reason: "timeout" });
  });

  it("drops non-https thumbnails", async () => {
    const r = await fetchPreview("youtube", "https://www.youtube.com/shorts/abcdef01", {
      fetch: () => json({ title: "x", thumbnail_url: "http://insecure/x.jpg" }),
    });
    expect(r).toEqual({ status: "fetched", title: "x", thumbnailUrl: null });
  });
});
