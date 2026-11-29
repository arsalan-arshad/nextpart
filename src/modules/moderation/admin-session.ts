import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "np_admin";
export const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;

/**
 * Stateless admin session token: `<expiresAtMs>.<hmac>`. The key mixes AUTH_SECRET with the
 * password hash, so changing either one signs the admin out everywhere.
 */
function sign(expires: number, key: string): string {
  return createHmac("sha256", key).update(`np-admin:${expires}`).digest("hex");
}

export function createAdminToken(key: string, now = Date.now()): string {
  const expires = now + ADMIN_SESSION_MS;
  return `${expires}.${sign(expires, key)}`;
}

export function verifyAdminToken(
  token: string | undefined,
  key: string,
  now = Date.now(),
): boolean {
  if (!token) return false;
  const [expiresRaw, mac] = token.split(".");
  const expires = Number(expiresRaw);
  if (!mac || !Number.isFinite(expires) || expires < now) return false;
  const expected = Buffer.from(sign(expires, key));
  const given = Buffer.from(mac);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
