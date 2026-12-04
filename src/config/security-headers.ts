/**
 * Baseline response headers for every route. Nothing here restricts scripts or styles, so it cannot
 * break the pages we ship (theme script, PostHog and JSON-LD are inline). A script-restricting CSP
 * needs per-request nonces and is a separate, larger change.
 */
export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  // Nobody may embed our pages in a frame; stops clickjacking. X-Frame-Options is the old spelling.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // One year, this host only (no includeSubDomains / preload: the short and media hosts are separate).
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

/**
 * Cover images come from our own route and are never pages, so they get the strictest policy. It
 * must be a separate rule after the global one in next.config: a header set by the route handler is
 * replaced by the global Content-Security-Policy, and a later matching rule replaces that one.
 */
export const MEDIA_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
];
