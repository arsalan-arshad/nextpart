import { describe, expect, it } from "vitest";
import { MEDIA_HEADERS, SECURITY_HEADERS } from "./security-headers";

const get = (k: string) =>
  SECURITY_HEADERS.find((h) => h.key.toLowerCase() === k.toLowerCase())?.value;

describe("SECURITY_HEADERS", () => {
  it("forbids framing, plugins and foreign base URLs", () => {
    const csp = get("content-security-policy")!;
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });

  it("does not restrict scripts or styles (inline theme/PostHog/JSON-LD would break)", () => {
    const csp = get("content-security-policy")!;
    for (const d of [
      "default-src",
      "script-src",
      "style-src",
      "img-src",
      "connect-src",
      "form-action",
    ]) {
      expect(csp).not.toContain(d);
    }
  });

  it("sets the standard hardening headers once each", () => {
    for (const k of [
      "X-Frame-Options",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
    ]) {
      expect(SECURITY_HEADERS.filter((h) => h.key === k)).toHaveLength(1);
    }
    expect(get("strict-transport-security")).not.toMatch(/includeSubDomains|preload/);
  });

  it("serves media with a policy that allows nothing", () => {
    expect(MEDIA_HEADERS).toEqual([
      { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
    ]);
  });
});
