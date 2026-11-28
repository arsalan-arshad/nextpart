import { describe, expect, it } from "vitest";
import { suggestSlug, validateSlug } from "./slug";

describe("suggestSlug", () => {
  it("kebab-cases titles", () => {
    expect(suggestSlug("My Robot: Part 1 (Origin)!")).toBe("my-robot-part-1-origin");
  });
  it("strips accents and trims hyphens", () => {
    expect(suggestSlug("  Café — Déjà vu  ")).toBe("cafe-deja-vu");
  });
  it("caps length without a trailing hyphen", () => {
    const s = suggestSlug(`${"word ".repeat(30)}`);
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
  it("returns empty for symbol-only titles", () => {
    expect(suggestSlug("!!!")).toBe("");
  });
});

describe("validateSlug", () => {
  it.each(["abc", "my-series", "part-2", "a1b"])("accepts %s", (s) => {
    expect(validateSlug(s)).toEqual({ ok: true, slug: s });
  });
  it.each(["ab", "x".repeat(61), "-lead", "trail-", "dou--ble", "Has Space", "under_score", ""])(
    "rejects %j",
    (s) => {
      const r = validateSlug(s);
      expect(!r.ok && r.error.code).toBe("SLUG_INVALID");
    },
  );
});
