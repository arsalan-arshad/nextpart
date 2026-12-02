import { NextResponse, type NextRequest } from "next/server";
import { appOrigin, shortOrigin } from "@/src/config/brand";
import { resolveRouting } from "@/src/lib/routing";
import { VISITOR_COOKIE, parseVisitorId, visitorCookieOptions } from "@/src/lib/visitor";

/**
 * Next.js 16 renamed `middleware` to `proxy` (Node.js runtime). Routing logic lives in
 * src/lib/routing.ts so it can be unit-tested without Next.js. This file also sets the
 * anonymous first-party `np_vid` visitor cookie when it is missing or malformed.
 */
export function proxy(request: NextRequest) {
  // Make a freshly minted id visible to the page / route handler of this same request.
  let minted: string | null = null;
  if (!parseVisitorId(request.cookies.get(VISITOR_COOKIE)?.value)) {
    minted = crypto.randomUUID();
    request.cookies.set(VISITOR_COOKIE, minted);
  }
  const withVisitor = <T extends NextResponse>(response: T): T => {
    if (minted) {
      response.cookies.set(
        VISITOR_COOKIE,
        minted,
        visitorCookieOptions(process.env.NODE_ENV === "production"),
      );
    }
    return response;
  };

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const decision = resolveRouting({
    host,
    pathname: request.nextUrl.pathname,
    appOrigin: appOrigin(),
    shortOrigin: shortOrigin(),
  });

  if (decision.type === "redirect") {
    return withVisitor(NextResponse.redirect(decision.location, decision.status));
  }
  if (decision.type === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    return withVisitor(NextResponse.rewrite(url, { request: { headers: request.headers } }));
  }
  return withVisitor(NextResponse.next({ request: { headers: request.headers } }));
}

export const config = {
  // Skip Next.js internals, static files and /media (images carry no visitor cookie).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|media/).*)"],
};
