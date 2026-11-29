import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { envKeys, parseEnv } from "@/src/server/env";

const examplePath = path.resolve(__dirname, "../../.env.example");

function exampleKeys(): string[] {
  return fs
    .readFileSync(examplePath, "utf8")
    .split("\n")
    .map((line) => /^([A-Z][A-Z0-9_]*)=/.exec(line)?.[1])
    .filter((key): key is string => Boolean(key));
}

describe(".env.example", () => {
  it("lists exactly the keys the Zod schema knows", () => {
    expect([...exampleKeys()].sort()).toEqual([...envKeys].sort());
  });

  it("contains no real secret values", () => {
    const text = fs.readFileSync(examplePath, "utf8");
    for (const key of [
      "AUTH_SECRET",
      "RESEND_API_KEY",
      "INTERNAL_CRON_SECRET",
      "S3_SECRET_ACCESS_KEY",
    ]) {
      expect(text).toMatch(new RegExp(`^${key}=$`, "m"));
    }
  });
});

describe("parseEnv", () => {
  const base = { DATABASE_URL: "postgresql://u:p@localhost:5432/db" };

  it("accepts a minimal development environment and applies defaults", () => {
    const env = parseEnv({ ...base, NODE_ENV: "development" });
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.S3_REGION).toBe("auto");
  });

  it("treats empty strings as unset", () => {
    const env = parseEnv({ ...base, RESEND_API_KEY: "", S3_ENDPOINT: "", AUTH_URL: "" });
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.S3_ENDPOINT).toBeUndefined();
    expect(env.AUTH_URL).toBeUndefined();
  });

  it("requires DATABASE_URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects malformed URLs", () => {
    expect(() => parseEnv({ ...base, NEXT_PUBLIC_APP_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_APP_URL/,
    );
  });

  it("requires auth and mail settings in production", () => {
    expect(() => parseEnv({ ...base, NODE_ENV: "production" })).toThrow(/AUTH_SECRET/);
    const ok = parseEnv({
      ...base,
      NODE_ENV: "production",
      AUTH_SECRET: "x".repeat(32),
      AUTH_URL: "https://app.example.test",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "App <noreply@example.test>",
    });
    expect(ok.NODE_ENV).toBe("production");
  });
});

describe("display-only public values", () => {
  it("ignores a malformed contact email and github url instead of throwing", () => {
    const parsed = parseEnv({
      DATABASE_URL: "postgres://u:p@localhost:5432/d",
      AUTH_SECRET: "x".repeat(32),
      NEXT_PUBLIC_CONTACT_EMAIL: "not an email",
      NEXT_PUBLIC_GITHUB_URL: "github.com/x",
    });
    expect(parsed.NEXT_PUBLIC_CONTACT_EMAIL).toBeUndefined();
    expect(parsed.NEXT_PUBLIC_GITHUB_URL).toBeUndefined();
  });
});
