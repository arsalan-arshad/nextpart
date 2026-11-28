import { describe, expect, it } from "vitest";
import { generateToken, hashToken, normalizeEmail, tokenMatches } from "./tokens";

describe("follow tokens", () => {
  it("generates unguessable, unique tokens", () => {
    const a = generateToken();
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(a).not.toBe(generateToken());
  });
  it("hashes deterministically and never stores the raw token", () => {
    const t = generateToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(t)).not.toContain(t);
  });
  it("matches only the right token", () => {
    const t = generateToken();
    expect(tokenMatches(t, hashToken(t))).toBe(true);
    expect(tokenMatches(generateToken(), hashToken(t))).toBe(false);
    expect(tokenMatches(t, "zz")).toBe(false);
  });
  it("normalizes emails", () => {
    expect(normalizeEmail("  Foo@Bar.COM ")).toBe("foo@bar.com");
  });
});
