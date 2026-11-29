import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Admin password hashes look like `scrypt:<saltHex>:<hashHex>` (no `$`, so env files and
 * hosting dashboards do not try to expand them). Generate one with `pnpm admin:hash`.
 */
const KEY_LENGTH = 64;
const COST = { N: 16384, r: 8, p: 1 } as const;

export function hashAdminPassword(password: string, salt: Buffer = randomBytes(16)): string {
  const hash = scryptSync(password, salt, KEY_LENGTH, COST);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyAdminPassword(password: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.trim().split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  if (expected.length !== KEY_LENGTH) return false;
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), KEY_LENGTH, COST);
  return timingSafeEqual(actual, expected);
}

/** Constant-time string comparison for the admin email. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a.trim().toLowerCase());
  const y = Buffer.from(b.trim().toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}
