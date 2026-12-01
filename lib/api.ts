import "server-only";
import { redirect } from "next/navigation";
import { API_BASE_URL } from "./config";
import { getSessionToken } from "./session";

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | QueryValue[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function buildQuery(query?: Query): string {
  if (!query) return "";
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : [value];
    for (const v of values) {
      if (v === undefined || v === null || v === "") continue;
      sp.append(key, String(v));
    }
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Attach the admin bearer token (default true). */
  auth?: boolean;
  /** Explicit token (used right after login, before the cookie is readable). */
  token?: string;
  /**
   * When true (default for authenticated calls) a 401 sends the admin back
   * to /login via the /logout route, which also clears the stale cookie.
   */
  redirectOn401?: boolean;
}

function messageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "message" in body) {
    const m = (body as { message: unknown }).message;
    if (Array.isArray(m)) return m.join("; ");
    if (typeof m === "string" && m) return m;
  }
  return fallback;
}

/**
 * Server-side fetch against the admin API. Throws `ApiError` on non-2xx,
 * mapping Nest's `{ statusCode, message, code }` body.
 */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = true, redirectOn401 = auth } = opts;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = opts.token ?? (await getSessionToken());
    if (!token) {
      if (redirectOn401) redirect("/logout?reason=expired");
      throw new ApiError(401, "Not signed in");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (err) {
    throw new ApiError(
      503,
      `Backend unreachable (${API_BASE_URL}): ${err instanceof Error ? err.message : String(err)}`,
      "BACKEND_UNREACHABLE",
    );
  }

  const text = await res.text();
  let parsed: unknown = undefined;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && redirectOn401) redirect("/logout?reason=expired");
    const code =
      parsed && typeof parsed === "object" && "code" in parsed
        ? String((parsed as { code: unknown }).code)
        : undefined;
    throw new ApiError(res.status, messageFrom(parsed, res.statusText || "Request failed"), code, parsed);
  }
  return parsed as T;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: { status: number; message: string; code?: string } };

/** Like `api` but returns a result object so pages can render inline error states. */
export async function tryApi<T>(path: string, opts: RequestOptions = {}): Promise<Result<T>> {
  try {
    return { ok: true, data: await api<T>(path, opts) };
  } catch (err) {
    if (err instanceof ApiError) {
      return { ok: false, error: { status: err.status, message: err.message, code: err.code } };
    }
    throw err; // redirect() and unexpected errors propagate
  }
}
