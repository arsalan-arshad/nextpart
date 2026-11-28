import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function folders(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [];
    const full = path.join(dir, entry.name);
    return [full, ...folders(full)];
  });
}

describe("app directory", () => {
  it("has no folder starting with @ (those are Next.js parallel routes)", () => {
    const offenders = folders(path.resolve(__dirname, "../../app")).filter((dir) =>
      path.basename(dir).startsWith("@"),
    );
    expect(offenders).toEqual([]);
  });

  it("hosts the public routes under app/u and app/s", () => {
    const root = path.resolve(__dirname, "../../app");
    expect(fs.existsSync(path.join(root, "u/[handle]/page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(root, "u/[handle]/[slug]/page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(root, "s/[code]/route.ts"))).toBe(true);
  });
});
