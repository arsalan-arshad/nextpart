import { SeriesError } from "./errors";

/** No ambiguous characters (no i, l, o, 0, 1). */
export const SHORT_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const SHORT_CODE_LENGTH = 8;

/** Injected so the domain stays free of crypto/vendor imports and is testable. */
export interface RandomSource {
  /** Uniform integer in [0, max). */
  int(max: number): number;
}

export function generateShortCode(random: RandomSource, length = SHORT_CODE_LENGTH): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += SHORT_CODE_ALPHABET.charAt(random.int(SHORT_CODE_ALPHABET.length));
  }
  return out;
}

/**
 * Generate a code that `isTaken` reports as free, retrying on collision.
 * The repository still relies on the unique index as the final guard.
 */
export async function generateUniqueShortCode(
  random: RandomSource,
  isTaken: (code: string) => Promise<boolean>,
  maxAttempts = 8,
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = generateShortCode(random);
    if (!(await isTaken(code))) return code;
  }
  throw new SeriesError("SHORT_CODE_EXHAUSTED", "Could not generate a unique short code.");
}
