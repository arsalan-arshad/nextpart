import { describe, expect, it } from "vitest";
import { DEFAULT_RANGE_DAYS, parseRangeDays, rangeFromDays } from "./range";

describe("parseRangeDays", () => {
  it("accepts supported values", () => {
    expect(parseRangeDays("7")).toBe(7);
    expect(parseRangeDays("90")).toBe(90);
    expect(parseRangeDays(["7", "90"])).toBe(7);
  });
  it("falls back to 30 for anything else", () => {
    for (const v of [undefined, null, "", "abc", "0", "-7", "365", "7.5"]) {
      expect(parseRangeDays(v)).toBe(DEFAULT_RANGE_DAYS);
    }
  });
});

describe("rangeFromDays", () => {
  it("covers the last N days up to now", () => {
    const now = new Date("2026-03-31T12:00:00Z");
    const r = rangeFromDays(30, now);
    expect(r.to).toEqual(now);
    expect(r.from.toISOString()).toBe("2026-03-01T12:00:00.000Z");
    expect(r.days).toBe(30);
  });
});
