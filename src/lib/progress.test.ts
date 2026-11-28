import { describe, expect, it } from "vitest";
import { parseProgress, progressKey, resolveContinue, serializeProgress } from "./progress";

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
