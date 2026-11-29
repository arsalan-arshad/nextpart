import { describe, expect, it } from "vitest";
import { parseProgress, progressKey, resolveContinue, resolveNext, serializeProgress } from "./progress";

describe("progress", () => {
  it("uses the documented key", () => {
    expect(progressKey("abc")).toBe("nextpart:progress:abc");
  });
  it("round-trips", () => {
    const raw = serializeProgress("p1", 3, new Date("2026-01-02T03:04:05Z"));
    expect(JSON.parse(raw)).toEqual({
      partId: "p1",
      position: 3,
      updatedAt: "2026-01-02T03:04:05.000Z",
    });
    expect(parseProgress(raw)).toMatchObject({ partId: "p1", position: 3 });
  });
  it.each([
    null,
    "",
    "nope",
    "[]",
    "null",
    '{"partId":1}',
    '{"partId":"a","position":1.5,"updatedAt":"x"}',
  ])("treats %j as no progress", (raw) => expect(parseProgress(raw)).toBeNull());
  it("ignores progress for a part that no longer exists", () => {
    const p = { partId: "gone", position: 2, updatedAt: "x" };
    expect(resolveContinue(p, [{ id: "a", position: 1 }])).toBeNull();
    expect(resolveContinue({ ...p, partId: "a" }, [{ id: "a", position: 1 }])).toEqual({
      partId: "a",
      position: 1,
    });
  });
});

describe("resolveNext", () => {
  const parts = [
    { id: "a", position: 1 },
    { id: "b", position: 2 },
    { id: "c", position: 4 },
  ];
  const at = (partId: string, position: number) => ({ partId, position, updatedAt: "2026-01-01T00:00:00Z" });
  it("offers the part after the last one watched", () => {
    expect(resolveNext(at("a", 1), parts)).toEqual({ kind: "next", partId: "b", position: 2 });
    expect(resolveNext(at("b", 2), parts)).toEqual({ kind: "next", partId: "c", position: 4 });
  });
  it("says caught up after the last part, and ignores unknown parts", () => {
    expect(resolveNext(at("c", 4), parts)).toEqual({ kind: "caught-up", position: 4 });
    expect(resolveNext(at("gone", 1), parts)).toBeNull();
    expect(resolveNext(null, parts)).toBeNull();
  });
});
