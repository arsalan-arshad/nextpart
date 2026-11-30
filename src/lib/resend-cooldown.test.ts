import { describe, expect, it } from "vitest";
import { cooldownRemaining, formatCountdown, RESEND_COOLDOWN_SECONDS } from "./resend-cooldown";

describe("resend cooldown", () => {
  it("is 3 minutes right after sending", () => {
    expect(cooldownRemaining(1_000_000, 1_000_000)).toBe(RESEND_COOLDOWN_SECONDS);
    expect(RESEND_COOLDOWN_SECONDS).toBe(180);
  });
  it("counts down and reaches zero", () => {
    expect(cooldownRemaining(0, 60_000)).toBe(120);
    expect(cooldownRemaining(0, 180_000)).toBe(0);
    expect(cooldownRemaining(0, 999_999)).toBe(0);
  });
  it("is zero with no timestamp or a garbage one", () => {
    expect(cooldownRemaining(null, 5)).toBe(0);
    expect(cooldownRemaining(Number.NaN, 5)).toBe(0);
  });
  it("never exceeds the cooldown if the clock moved back", () => {
    expect(cooldownRemaining(10_000_000, 0)).toBe(RESEND_COOLDOWN_SECONDS);
  });
  it("formats m:ss", () => {
    expect(formatCountdown(180)).toBe("3:00");
    expect(formatCountdown(125)).toBe("2:05");
    expect(formatCountdown(0)).toBe("0:00");
  });
});
