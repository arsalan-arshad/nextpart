import { describe, expect, it } from "vitest";
import { cleanPartTitle, partLabel } from "./part-title";

describe("cleanPartTitle", () => {
  it.each([
    ["Part 1: Demo day", "Demo day"],
    ["part 2 - Launch", "Launch"],
    ["Part 3. Wrap up", "Wrap up"],
    ["Part 4 – Q&A", "Q&A"],
    ["Part 5) Bonus", "Bonus"],
    ["Part #6: Bloopers", "Bloopers"],
    ["  PART 7:   Spaced  ", "Spaced"],
    ["Part 8", null],
    ["Part 9:", null],
  ])("%j -> %j", (input, expected) => expect(cleanPartTitle(input)).toBe(expected));

  it.each([
    "Part 2 of my life",
    "Part 1-2 recap",
    "Part 1: 2 ways to cook",
    "Apart 1: not a label",
    "Demo day, part 1",
    "Partly cloudy",
  ])("leaves %j alone", (input) => expect(cleanPartTitle(input)).toBe(input));

  it("handles empty input", () => {
    expect(cleanPartTitle(null)).toBeNull();
    expect(cleanPartTitle(undefined)).toBeNull();
    expect(cleanPartTitle("   ")).toBeNull();
  });
});

describe("partLabel", () => {
  it("never doubles the label", () => {
    expect(partLabel(1, "Part 1: Demo day")).toBe("Part 1: Demo day");
    expect(partLabel(2, "Demo day")).toBe("Part 2: Demo day");
    expect(partLabel(3, "Part 3")).toBe("Part 3");
    expect(partLabel(4, null)).toBe("Part 4");
  });
});
