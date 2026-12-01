import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "pv_admin_session";

/**
 * Optimistic auth gate: every console route needs the session cookie.
 * The token itself is verified by the backend on each API call (a rejected
 * token sends the admin through /logout back to /login).
 */
export function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const url = new URL("/login", request.url);
    const next = request.nextUrl.pathname + request.nextUrl.search;
    if (next !== "/") url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  matcher: ["/((?!login|logout|_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
