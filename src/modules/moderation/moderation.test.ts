import { describe, expect, it } from "vitest";
import {
  createAdminToken,
  hashAdminPassword,
  isReportReason,
  safeEqual,
  verifyAdminPassword,
  verifyAdminToken,
  ADMIN_SESSION_MS,
} from "./index";

describe("admin password", () => {
  it("verifies only the right password", () => {
    const hash = hashAdminPassword("correct horse battery");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(hash).not.toContain("$");
    expect(verifyAdminPassword("correct horse battery", hash)).toBe(true);
    expect(verifyAdminPassword("wrong", hash)).toBe(false);
  });
  it("rejects missing or malformed hashes", () => {
    expect(verifyAdminPassword("x", undefined)).toBe(false);
    expect(verifyAdminPassword("x", "plaintext")).toBe(false);
    expect(verifyAdminPassword("x", "scrypt:zz:zz")).toBe(false);
  });
  it("compares emails case-insensitively", () => {
    expect(safeEqual("Admin@Example.com ", "admin@example.com")).toBe(true);
    expect(safeEqual("a@b.co", "c@d.co")).toBe(false);
  });
});

describe("admin session token", () => {
  it("accepts a fresh token and rejects tampering, expiry and other keys", () => {
    const now = 1_000_000;
    const token = createAdminToken("key", now);
    expect(verifyAdminToken(token, "key", now + 1000)).toBe(true);
    expect(verifyAdminToken(token, "other", now + 1000)).toBe(false);
    expect(verifyAdminToken(token, "key", now + ADMIN_SESSION_MS + 1)).toBe(false);
    expect(verifyAdminToken(token.replace(/.$/, "0"), "key", now + 1000)).toBe(false);
    expect(verifyAdminToken(undefined, "key", now)).toBe(false);
    expect(verifyAdminToken("nope", "key", now)).toBe(false);
  });
});

describe("report reasons", () => {
  it("knows the adult content reason", () => {
    expect(isReportReason("adult_sexual")).toBe(true);
    expect(isReportReason("nope")).toBe(false);
  });
});
