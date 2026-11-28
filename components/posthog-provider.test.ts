import { describe, expect, it } from "vitest";
import { isViewerPath } from "./posthog-provider";

describe("isViewerPath", () => {
  it.each(["/@handle", "/@handle/slug", "/u/handle/slug", "/s/abc12345"])("skips %s", (p) => {
    expect(isViewerPath(p)).toBe(true);
  });
  it.each(["/", "/login", "/dashboard", "/privacy"])("tracks %s", (p) => {
    expect(isViewerPath(p)).toBe(false);
  });
});
