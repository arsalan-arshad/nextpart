import { describe, expect, it } from "vitest";
import { buildFunnel, clickThroughRate, dropOff, formatPercent, safeRatio } from "./funnel";

const part = (position: number, uniqueClicks: number, totalClicks = uniqueClicks) => ({
  partId: `p${position}`,
  position,
  title: null,
  totalClicks,
  uniqueClicks,
});

describe("dropOff", () => {
  it("is 1 - next/previous", () => {
    expect(dropOff(100, 60)).toBeCloseTo(0.4);
    expect(dropOff(10, 10)).toBe(0);
    expect(dropOff(10, 0)).toBe(1);
  });
  it("is null (not NaN or Infinity) when nobody clicked the previous part", () => {
    expect(dropOff(0, 0)).toBeNull();
    expect(dropOff(0, 5)).toBeNull();
  });
  it("goes negative when later parts have more unique clickers", () => {
    expect(dropOff(10, 15)).toBeCloseTo(-0.5);
  });
});

describe("buildFunnel", () => {
  it("returns an empty funnel for no parts", () => {
    expect(buildFunnel([])).toEqual([]);
  });

  it("has no drop-off on the first part", () => {
    expect(buildFunnel([part(1, 8)])[0]?.dropOff).toBeNull();
  });

  it("computes drop-off between neighbours from unique clicks", () => {
    const steps = buildFunnel([part(1, 100), part(2, 50), part(3, 40)]);
    expect(steps.map((s) => s.dropOff)).toEqual([null, 0.5, expect.closeTo(0.2)]);
  });

  it("uses unique clicks, not raw clicks", () => {
    // Part 1: 4 raw clicks by 2 visitors. Part 2: 10 raw clicks by 1 visitor.
    const steps = buildFunnel([part(1, 2, 4), part(2, 1, 10)]);
    expect(steps[1]?.dropOff).toBeCloseTo(0.5);
    expect(steps[0]?.totalClicks).toBe(4);
    expect(steps[1]?.totalClicks).toBe(10);
  });

  it("gives null after a part nobody clicked, and recovers for later pairs", () => {
    const steps = buildFunnel([part(1, 5), part(2, 0), part(3, 0), part(4, 2)]);
    expect(steps.map((s) => s.dropOff)).toEqual([null, 1, null, null]);
  });

  it("is null when the very first part has no clicks", () => {
    expect(buildFunnel([part(1, 0), part(2, 3)]).map((s) => s.dropOff)).toEqual([null, null]);
  });

  it("sorts by position and does not mutate its input", () => {
    const input = [part(3, 1), part(1, 4), part(2, 2)];
    const steps = buildFunnel(input);
    expect(steps.map((s) => s.position)).toEqual([1, 2, 3]);
    expect(input.map((s) => s.position)).toEqual([3, 1, 2]);
    expect(steps[1]?.dropOff).toBeCloseTo(0.5);
  });

  it("allows negative drop-off for deep-link arrivals", () => {
    expect(buildFunnel([part(1, 2), part(2, 3)])[1]?.dropOff).toBeCloseTo(-0.5);
  });
});

describe("ratios and formatting", () => {
  it("safeRatio guards non-positive denominators", () => {
    expect(safeRatio(1, 0)).toBeNull();
    expect(safeRatio(1, -2)).toBeNull();
    expect(safeRatio(1, Number.NaN)).toBeNull();
    expect(safeRatio(1, 4)).toBe(0.25);
  });
  it("clickThroughRate is null with no page views", () => {
    expect(clickThroughRate(0, 0)).toBeNull();
    expect(clickThroughRate(4, 1)).toBe(0.25);
  });
  it("formatPercent rounds and handles null", () => {
    expect(formatPercent(0.4)).toBe("40%");
    expect(formatPercent(0.666)).toBe("67%");
    expect(formatPercent(-0.5)).toBe("-50%");
    expect(formatPercent(null)).toBe("–");
    expect(formatPercent(Number.NaN)).toBe("–");
  });
});
