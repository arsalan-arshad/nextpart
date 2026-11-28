import { describe, expect, it } from "vitest";
import { SHORT_CODE_ALPHABET, generateShortCode, generateUniqueShortCode } from "./short-code";

const seq = (values: number[]) => {
  let i = 0;
  return { int: (max: number) => (values[i++ % values.length] ?? 0) % max };
};

describe("short codes", () => {
  it("uses only the safe alphabet and 8 chars", () => {
    const code = generateShortCode({ int: (max) => Math.floor(Math.random() * max) });
    expect(code).toMatch(new RegExp(`^[${SHORT_CODE_ALPHABET}]{8}$`));
    expect(SHORT_CODE_ALPHABET).not.toMatch(/[ilo01]/);
  });

  it("retries on collision and returns a free code", async () => {
    const taken = new Set([generateShortCode(seq([0]))]);
    const random = seq([0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const checks: string[] = [];
    const code = await generateUniqueShortCode(random, async (c) => {
      checks.push(c);
      return taken.has(c);
    });
    expect(checks).toHaveLength(2);
    expect(taken.has(code)).toBe(false);
  });

  it("gives up after maxAttempts", async () => {
    await expect(generateUniqueShortCode(seq([1]), async () => true, 3)).rejects.toMatchObject({
      code: "SHORT_CODE_EXHAUSTED",
    });
  });
});
