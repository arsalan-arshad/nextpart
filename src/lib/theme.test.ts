import { describe, expect, it, vi } from "vitest";
import { THEME_KEY, parseTheme, themeInitScript } from "./theme";

function run(stored: string | null | "throw") {
  const attrs: Record<string, string> = {};
  const localStorage = {
    getItem: (k: string) => {
      if (stored === "throw") throw new Error("blocked");
      return k === THEME_KEY ? stored : null;
    },
  };
  const document = {
    documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
  };
  new Function("localStorage", "document", themeInitScript)(localStorage, document);
  return attrs;
}

describe("theme", () => {
  it("parses only light and dark; everything else is system", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    for (const v of ["system", "", null, undefined, "blue", 1])
      expect(parseTheme(v)).toBe("system");
  });

  it("init script applies a saved choice", () => {
    expect(run("dark")).toEqual({ "data-theme": "dark" });
    expect(run("light")).toEqual({ "data-theme": "light" });
  });

  it("init script leaves the attribute off for system, junk, or blocked storage", () => {
    expect(run(null)).toEqual({});
    expect(run("system")).toEqual({});
    expect(run("purple")).toEqual({});
    expect(run("throw")).toEqual({});
    vi.restoreAllMocks();
  });
});
