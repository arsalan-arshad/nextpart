import { describe, expect, it } from "vitest";
import { resolveRouting, RESERVED_PATHS } from "@/src/lib/routing";

const prod = {
  appOrigin: "https://app.example.test",
  shortOrigin: "https://s.example.test",
};

const app = (pathname: string) => resolveRouting({ host: "app.example.test", pathname, ...prod });
const short = (pathname: string) => resolveRouting({ host: "s.example.test", pathname, ...prod });

describe("@handle rewrites", () => {
  it("rewrites /@pallet.the.robot/winrar-saga to /u/pallet.the.robot/winrar-saga", () => {
    expect(app("/@pallet.the.robot/winrar-saga")).toEqual({
      type: "rewrite",
      pathname: "/u/pallet.the.robot/winrar-saga",
    });
  });

  it("rewrites a bare /@handle to the profile route", () => {
    expect(app("/@nanadotsays")).toEqual({ type: "rewrite", pathname: "/u/nanadotsays" });
  });

  it("treats an encoded %40 like @", () => {
    expect(app("/%40nanadotsays/part-one")).toEqual({
      type: "rewrite",
      pathname: "/u/nanadotsays/part-one",
    });
  });

  it("ignores a trailing slash", () => {
    expect(app("/@nanadotsays/part-one/")).toEqual({
      type: "rewrite",
      pathname: "/u/nanadotsays/part-one",
    });
  });

  it("passes through paths with extra segments or bad characters", () => {
    expect(app("/@handle/slug/extra")).toEqual({ type: "pass" });
    expect(app("/@ha ndle")).toEqual({ type: "pass" });
    expect(app("/@")).toEqual({ type: "pass" });
  });

  it("passes through ordinary app paths", () => {
    for (const path of ["/", "/login", "/dashboard", "/privacy", "/api/auth/session"]) {
      expect(app(path)).toEqual({ type: "pass" });
    }
  });
});

describe("short host", () => {
  it("rewrites /:code to /s/:code", () => {
    expect(short("/k7m2xq9")).toEqual({ type: "rewrite", pathname: "/s/k7m2xq9" });
  });

  it("redirects the short host root to the canonical app origin", () => {
    expect(short("/")).toEqual({
      type: "redirect",
      location: "https://app.example.test/",
      status: 302,
    });
  });

  it("never treats reserved paths as short codes", () => {
    for (const reserved of RESERVED_PATHS) {
      expect(short(`/${reserved}`)).toEqual({ type: "pass" });
    }
  });

  it("does not rewrite multi-segment paths", () => {
    expect(short("/abc/def")).toEqual({ type: "pass" });
  });

  it("does not apply @handle rewrites on the short host", () => {
    expect(short("/@handle/slug")).toEqual({ type: "pass" });
  });

  it("compares hosts case-insensitively", () => {
    expect(resolveRouting({ host: "S.Example.Test", pathname: "/abc2345", ...prod })).toEqual({
      type: "rewrite",
      pathname: "/s/abc2345",
    });
  });
});

describe("local development (app and short origin are the same host)", () => {
  const local = { appOrigin: "http://localhost:3000", shortOrigin: "http://localhost:3000" };

  it("does not turn arbitrary paths into short codes", () => {
    expect(resolveRouting({ host: "localhost:3000", pathname: "/anything", ...local })).toEqual({
      type: "pass",
    });
  });

  it("still rewrites @handle paths", () => {
    expect(resolveRouting({ host: "localhost:3000", pathname: "/@a.b/c", ...local })).toEqual({
      type: "rewrite",
      pathname: "/u/a.b/c",
    });
  });
});
