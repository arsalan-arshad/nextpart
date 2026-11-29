import { describe, expect, it } from "vitest";
import { truncateReferrer, utcDayStart, REFERRER_MAX_LENGTH } from "./events";

describe("utcDayStart", () => {
  it("returns midnight UTC of the same UTC day", () => {
    expect(utcDayStart(new Date("2026-03-05T23:59:59.999Z")).toISOString()).toBe(
      "2026-03-05T00:00:00.000Z",
    );
    expect(utcDayStart(new Date("2026-03-06T00:00:00.000Z")).toISOString()).toBe(
      "2026-03-06T00:00:00.000Z",
    );
  });
  it("uses UTC even when the instant is a different local date", () => {
    // 2026-03-05T23:30-05:00 is already 2026-03-06 in UTC.
    expect(utcDayStart(new Date("2026-03-05T23:30:00-05:00")).toISOString()).toBe(
      "2026-03-06T00:00:00.000Z",
    );
  });
});

describe("truncateReferrer", () => {
  it("keeps origin and path, drops query, fragment and credentials", () => {
    expect(truncateReferrer("https://u:p@l.instagram.com/out/a?u=secret&e=1#frag")).toBe(
      "https://l.instagram.com/out/a",
    );
  });
  it("returns null for empty, invalid or non-http values", () => {
    expect(truncateReferrer(null)).toBeNull();
    expect(truncateReferrer("")).toBeNull();
    expect(truncateReferrer("not a url")).toBeNull();
    expect(truncateReferrer("android-app://com.instagram.android")).toBeNull();
  });
  it("caps the length", () => {
    const out = truncateReferrer(`https://example.com/${"a".repeat(500)}`);
    expect(out?.length).toBe(REFERRER_MAX_LENGTH);
  });
});
