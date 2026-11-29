const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Short code a creator puts in their bio, e.g. `nextpart-k3m9qx`. No look-alike characters. */
export function generateVerifyCode(int: (max: number) => number): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[int(ALPHABET.length)];
  return `nextpart-${out}`;
}
