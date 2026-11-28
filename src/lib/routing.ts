/**
 * Pure routing helpers used by proxy.ts (the Next.js 16 name for middleware).
 * No Next.js imports here, so they are trivially unit-testable.
 *
 * Public URLs look like /@handle/slug, but folders starting with "@" are parallel
 * routes in Next.js, so the real pages live under app/u/. We rewrite instead.
 */

/** Paths that must never be treated as short codes on the short host. */
export const RESERVED_PATHS: ReadonlySet<string> = new Set([
  "s",
  "u",
  "api",
  "login",
  "auth",
  "dashboard",
  "privacy",
  "terms",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export type RoutingDecision =
  | { type: "rewrite"; pathname: string }
  | { type: "redirect"; location: string; status: 302 }
  | { type: "pass" };

export interface RoutingInput {
  /** Request host, e.g. "np.example.com" or "localhost:3000". */
  host: string;
  pathname: string;
  /** Origin of the canonical app, e.g. "https://app.example.com". */
  appOrigin: string;
  /** Origin of the short-link host. May equal appOrigin (local dev). */
  shortOrigin: string;
}

const PATH_SEGMENT = /^[A-Za-z0-9._-]+$/;

function hostOf(origin: string): string {
  try {
    return new URL(origin).host.toLowerCase();
  } catch {
    return "";
  }
}

function normaliseHost(host: string): string {
  return host.trim().toLowerCase();
}

/** Decode %40 so "/%40handle" behaves like "/@handle". */
function decodeAt(pathname: string): string {
  return pathname.replace(/^\/%40/i, "/@");
}

function rewriteAtPath(pathname: string): RoutingDecision | null {
  const path = decodeAt(pathname);
  if (!path.startsWith("/@")) return null;

  const segments = path.slice(2).split("/").filter(Boolean);
  const [handle, slug, ...rest] = segments;
  if (!handle || !PATH_SEGMENT.test(handle) || rest.length > 0) return null;

  if (slug === undefined) return { type: "rewrite", pathname: `/u/${handle}` };
  if (!PATH_SEGMENT.test(slug)) return null;
  return { type: "rewrite", pathname: `/u/${handle}/${slug}` };
}

export function resolveRouting(input: RoutingInput): RoutingDecision {
  const host = normaliseHost(input.host);
  const appHost = hostOf(input.appOrigin);
  const shortHost = hostOf(input.shortOrigin);

  // Short-host behaviour only applies when it is a different host from the app,
  // otherwise (local dev) every unknown path would look like a short code.
  const onShortHost = shortHost !== "" && shortHost !== appHost && host === shortHost;

  if (onShortHost) {
    const trimmed = input.pathname.replace(/^\/+|\/+$/g, "");
    if (trimmed === "") {
      return { type: "redirect", location: input.appOrigin.replace(/\/+$/, "") + "/", status: 302 };
    }
    const segments = trimmed.split("/");
    const code = segments[0];
    if (
      segments.length === 1 &&
      code &&
      !RESERVED_PATHS.has(code.toLowerCase()) &&
      PATH_SEGMENT.test(code)
    ) {
      return { type: "rewrite", pathname: `/s/${code}` };
    }
    return { type: "pass" };
  }

  return rewriteAtPath(input.pathname) ?? { type: "pass" };
}
