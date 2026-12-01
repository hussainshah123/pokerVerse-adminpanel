import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./config";

const secure =
  process.env.COOKIE_SECURE != null
    ? process.env.COOKIE_SECURE !== "false"
    : process.env.NODE_ENV === "production";

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value || undefined;
}

/** Only callable from Server Actions / Route Handlers. */
export async function setSessionToken(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/** Only callable from Server Actions / Route Handlers. */
export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
