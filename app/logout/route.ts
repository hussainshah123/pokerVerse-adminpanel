import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/config";

/**
 * GET /logout — used when the backend rejects the token (expired / revoked):
 * Server Components can't delete cookies, so they redirect here.
 * Interactive sign-out uses the POST Server Action instead.
 */
export function GET(request: NextRequest) {
  const reason = request.nextUrl.searchParams.get("reason");
  const url = new URL("/login", request.url);
  if (reason === "expired") url.searchParams.set("expired", "1");
  const res = NextResponse.redirect(url);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
