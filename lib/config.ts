import "server-only";

/**
 * Base URL of the PokerVerse backend. Server-side only: the browser never
 * talks to the backend directly, every call goes through this Next.js server
 * with the admin's bearer token read from an httpOnly cookie.
 */
export const API_BASE_URL = (
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:3000"
).replace(/\/+$/, "");

export const SESSION_COOKIE = "pv_admin_session";

/** Admin JWTs live 8h on the backend; keep the cookie aligned. */
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
