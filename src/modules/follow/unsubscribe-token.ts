import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stateless unsubscribe token: `${followId}.${hmac}`. Because tokens are hashed at
 * rest, a stored hash can't be turned back into a link for later emails; deriving
 * the token from the follow id and a server secret lets every email carry a working
 * link without storing the raw token. Rotating the secret invalidates old links.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mac(followId: string, secret: string): string {
  return createHmac("sha256", secret).update(`unsubscribe:${followId}`).digest("base64url");
}

export function signUnsubscribeToken(followId: string, secret: string): string {
  return `${followId}.${mac(followId, secret)}`;
}

/** Returns the follow id when the token is authentic, otherwise null. */
export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  const dot = token.indexOf(".");
  if (dot < 0) return null;
  const followId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(mac(followId, secret));
  if (!UUID.test(followId) || given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? followId : null;
}
