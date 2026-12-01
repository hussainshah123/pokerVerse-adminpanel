"use server";

import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import { clearSession, setSessionToken } from "@/lib/session";
import type { ActionState } from "@/lib/action-state";
import type { AdminLoginResponse } from "@/lib/admin.contracts";
import { freq, run, ValidationError } from "@/lib/mutate";

function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/login") && !s.startsWith("/logout") ? s : "/";
}

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Email and password are required", at: Date.now() };

  let res: AdminLoginResponse;
  try {
    res = await api<AdminLoginResponse>(`${ADMIN_API}/auth/login`, {
      method: "POST",
      body: { email, password },
      auth: false,
    });
  } catch (err) {
    if (err instanceof ApiError) {
      const message =
        err.status === 401
          ? "Invalid email or password"
          : err.status === 429
            ? "Too many attempts — wait a minute and try again"
            : err.message;
      return { ok: false, message, at: Date.now() };
    }
    throw err;
  }
  await setSessionToken(res.accessToken);
  redirect(res.admin.mustChangePassword ? "/account?mustChange=1" : safeNext(fd.get("next")));
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    const currentPassword = freq(fd, "currentPassword");
    const newPassword = freq(fd, "newPassword");
    const confirm = freq(fd, "confirmPassword");
    if (newPassword !== confirm) throw new ValidationError("New passwords don't match");
    if (newPassword.length < 12 || newPassword.length > 128) throw new ValidationError("New password must be 12–128 characters");
    if (newPassword === currentPassword) throw new ValidationError("New password must differ from the current one");
    try {
      await api(`${ADMIN_API}/auth/change-password`, {
        method: "POST",
        body: { currentPassword, newPassword },
        // 401 here means "wrong current password", not an expired session.
        redirectOn401: false,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) throw new ValidationError("Current password is incorrect");
      throw err;
    }
  }, "Password changed");
}
