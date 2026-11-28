import { NextResponse, type NextRequest } from "next/server";
import { appOrigin, shortOrigin } from "@/src/config/brand";
import { resolveRouting } from "@/src/lib/routing";

/**
 * Next.js 16 renamed `middleware` to `proxy` (Node.js runtime). Logic lives in
 * src/lib/routing.ts so it can be unit-tested without Next.js.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const decision = resolveRouting({
    host,
    pathname: request.nextUrl.pathname,
    appOrigin: appOrigin(),
    shortOrigin: shortOrigin(),
  });

  if (decision.type === "redirect") {
    return NextResponse.redirect(decision.location, decision.status);
  }
  if (decision.type === "rewrite") {
    const url = request.nextUrl.clone();
    url.pathname = decision.pathname;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next.js internals and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
