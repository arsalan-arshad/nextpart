import { describe, expect, it } from "vitest";
import { validateHandle } from "./handle";

describe("validateHandle", () => {
  it.each(["pallet.the.robot", "nanadotsays", "abc", "a_b", "user123", "a".repeat(30)])(
    "accepts %s",
    (h) => {
      expect(validateHandle(h)).toEqual({ ok: true, handle: h });
    },
  );

  it("lowercases and trims", () => {
    expect(validateHandle("  Pallet.Robot ")).toEqual({ ok: true, handle: "pallet.robot" });
  });

  it.each([
    "ab",
    "a".repeat(31),
    "has space",
    ".lead",
    "trail.",
    "_x_",
    "bad-dash",
    "émoji",
    "a/b",
  ])("rejects %s as invalid", (h) => {
    const r = validateHandle(h);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("HANDLE_INVALID");
  });

  it("rejects a leading @", () => {
    const r = validateHandle("@someone");
    expect(!r.ok && r.error.code).toBe("HANDLE_INVALID");
  });

  it.each([
    "admin",
    "api",
    "login",
    "dashboard",
    "nextpart",
    "np",
    "static",
    "auth",
    "s",
    "u",
    "privacy",
    "terms",
  ])("rejects reserved %s", (h) => {
    const r = validateHandle(h.length < 3 ? `${h}` : h);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(["HANDLE_RESERVED", "HANDLE_INVALID"]).toContain(r.error.code);
  });

  it("flags reserved words with a distinct code", () => {
    const r = validateHandle("Admin");
    expect(!r.ok && r.error.code).toBe("HANDLE_RESERVED");
  });
});
