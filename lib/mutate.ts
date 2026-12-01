import "server-only";
import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { api, ApiError, type Query } from "./api";
import type { ActionState } from "./action-state";

/* ------------------------------------------------------------- form utils */

export function fstr(fd: FormData, name: string): string | undefined {
  const v = fd.get(name);
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t === "" ? undefined : t;
}

export function freq(fd: FormData, name: string): string {
  const v = fstr(fd, name);
  if (v === undefined) throw new ValidationError(`${name} is required`);
  return v;
}

export function fnum(fd: FormData, name: string): number | undefined {
  const v = fstr(fd, name);
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new ValidationError(`${name} must be a number`);
  return n;
}

export function fint(fd: FormData, name: string): number | undefined {
  const n = fnum(fd, name);
  if (n !== undefined && !Number.isInteger(n)) throw new ValidationError(`${name} must be a whole number`);
  return n;
}

export function fbool(fd: FormData, name: string): boolean {
  return fd.get(name) === "true" || fd.get(name) === "on";
}

export function fjson<T = unknown>(fd: FormData, name: string): T | undefined {
  const v = fstr(fd, name);
  if (v === undefined) return undefined;
  try {
    return JSON.parse(v) as T;
  } catch {
    throw new ValidationError(`${name} must be valid JSON`);
  }
}

/** `datetime-local` → ISO string (interpreted as UTC). */
export function fdate(fd: FormData, name: string): string | undefined {
  const v = fstr(fd, name);
  if (!v) return undefined;
  const d = new Date(v.length === 16 ? `${v}:00Z` : v);
  if (Number.isNaN(d.getTime())) throw new ValidationError(`${name} must be a date`);
  return d.toISOString();
}

export function freason(fd: FormData): string {
  const r = fstr(fd, "reason");
  if (!r || r.length < 5) throw new ValidationError("A reason of at least 5 characters is required");
  return r;
}

export class ValidationError extends Error {}

/* --------------------------------------------------------------- runner */

/**
 * Runs a mutation, refreshes the current route on success and converts
 * errors into an `ActionState` the client dialog can render.
 */
export async function run(
  fn: () => Promise<unknown>,
  success: string | ((result: unknown) => string),
  opts: { data?: (result: unknown) => Record<string, unknown> | undefined } = {},
): Promise<ActionState> {
  try {
    const result = await fn();
    refresh();
    return {
      ok: true,
      message: typeof success === "function" ? success(result) : success,
      at: Date.now(),
      data: opts.data?.(result),
    };
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ValidationError) return { ok: false, message: err.message, at: Date.now() };
    if (err instanceof ApiError) {
      const msg =
        err.status === 403
          ? `Forbidden: ${err.message}`
          : `${err.message}${err.code ? ` (${err.code})` : ""}`;
      return { ok: false, message: msg, at: Date.now() };
    }
    console.error("[admin action]", err);
    return { ok: false, message: "Unexpected error — see server logs", at: Date.now() };
  }
}

/** Shorthand for a single API call mutation. */
export function call(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  query?: Query,
) {
  return () => api(path, { method, body, query });
}
