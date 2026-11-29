import { describe, expect, it } from "vitest";
import { classifySource } from "./source";
import { formatPlace, readGeo } from "./geo";

describe("classifySource", () => {
  it("trusts only our own src markers", () => {
    expect(classifySource({ src: "qr" })).toBe("qr");
    expect(classifySource({ src: "short", referrer: "https://t.co/x" })).toBe("short");
    expect(classifySource({ src: "instagram" })).toBe("direct");
  });
  it("classifies by referrer host", () => {
    expect(classifySource({ referrer: "https://l.instagram.com/?u=1" })).toBe("instagram");
    expect(classifySource({ referrer: "https://www.tiktok.com/@a" })).toBe("tiktok");
    expect(classifySource({ referrer: "https://youtu.be/abc" })).toBe("youtube");
    expect(classifySource({ referrer: "https://www.google.com.pk/" })).toBe("google");
    expect(classifySource({ referrer: "https://blog.example.net/post" })).toBe("other");
    expect(classifySource({ referrer: "https://nextpart.arsalandev.studio/", ownHosts: ["nextpart.arsalandev.studio"] })).toBe("direct");
    expect(classifySource({ referrer: "not a url" })).toBe("direct");
    expect(classifySource({})).toBe("direct");
  });
  it("does not match look-alike hosts", () => {
    expect(classifySource({ referrer: "https://notinstagram.com/" })).toBe("other");
  });
});

describe("readGeo", () => {
  const h = (o: Record<string, string>) => (n: string) => o[n] ?? null;
  it("reads country and city", () => {
    expect(readGeo(h({ "cf-ipcountry": "pk", "cf-ipcity": "Lahore" }))).toEqual({ country: "PK", city: "Lahore" });
    expect(readGeo(h({ "cf-ipcountry": "PK", "cf-ipcity": "Z%C3%BCrich" })).city).toBe("Zürich");
  });
  it("ignores unknown values", () => {
    expect(readGeo(h({ "cf-ipcountry": "XX", "cf-ipcity": "Nowhere" }))).toEqual({ country: null, city: null });
    expect(readGeo(h({ "cf-ipcountry": "T1" })).country).toBeNull();
    expect(readGeo(h({}))).toEqual({ country: null, city: null });
    expect(readGeo(h({ "cf-ipcountry": "PK", "cf-ipcity": "a".repeat(200) })).city).toHaveLength(80);
  });
  it("formats places", () => {
    expect(formatPlace("PK", "Lahore")).toBe("Lahore, PK");
    expect(formatPlace("PK", null)).toBe("PK");
    expect(formatPlace(null, null)).toBe("Unknown");
  });
});
