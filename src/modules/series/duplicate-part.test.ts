import { describe, expect, it } from "vitest";
import { findDuplicatePart } from "./duplicate-part";
import { normalizePartUrl } from "./part-url";

const parts = [
  { url: "https://www.youtube.com/shorts/abcdef01", position: 1 },
  { url: "https://www.instagram.com/reel/XyZ123/", position: 2 },
];

function normalized(input: string): string {
  const checked = normalizePartUrl(input);
  if (!checked.ok) throw checked.error;
  return checked.value.url;
}

describe("findDuplicatePart", () => {
  it("finds the part that already uses the link", () => {
    expect(
      findDuplicatePart(parts, normalized("https://www.youtube.com/shorts/abcdef01"))?.position,
    ).toBe(1);
  });
  it("sees through tracking parameters, which normalizing removes", () => {
    const link = normalized(
      "https://www.instagram.com/reel/XyZ123/?igsh=abc&utm_source=ig_web_copy_link",
    );
    expect(findDuplicatePart(parts, link)?.position).toBe(2);
  });
  it("returns nothing for a new link", () => {
    expect(
      findDuplicatePart(parts, normalized("https://www.youtube.com/shorts/zzzzzz99")),
    ).toBeUndefined();
    expect(
      findDuplicatePart([], normalized("https://www.youtube.com/shorts/abcdef01")),
    ).toBeUndefined();
  });
});
