import { describe, expect, it } from "vitest";
import { parseVisitorId, visitorCookieOptions } from "./visitor";

describe("parseVisitorId", () => {
  it("accepts a UUID and normalises case", () => {
    const id = crypto.randomUUID();
    expect(parseVisitorId(id)).toBe(id);
    expect(parseVisitorId(id.toUpperCase())).toBe(id);
  });
  it("rejects junk", () => {
    for (const v of [undefined, null, "", "abc", "1; DROP TABLE", `${crypto.randomUUID()}x`]) {
      expect(parseVisitorId(v)).toBeNull();
    }
  });
});

describe("visitorCookieOptions", () => {
  it("is HttpOnly, Lax, one year, Secure only in production", () => {
    expect(visitorCookieOptions(true)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 31536000,
    });
    expect(visitorCookieOptions(false).secure).toBe(false);
  });
});
