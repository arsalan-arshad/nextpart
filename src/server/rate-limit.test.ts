import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, resetRateLimits } from "./rate-limit";

beforeEach(resetRateLimits);

describe("rateLimit", () => {
  it("allows up to the limit then blocks, per key", () => {
    expect([1, 2, 3].map(() => rateLimit("a", 3, 1000, 0))).toEqual([true, true, true]);
    expect(rateLimit("a", 3, 1000, 10)).toBe(false);
    expect(rateLimit("b", 3, 1000, 10)).toBe(true);
  });
  it("recovers after the window", () => {
    rateLimit("a", 1, 1000, 0);
    expect(rateLimit("a", 1, 1000, 500)).toBe(false);
    expect(rateLimit("a", 1, 1000, 1500)).toBe(true);
  });
});
