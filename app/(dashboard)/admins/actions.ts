"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { ADMIN_ROLES, type AdminRole, type AdminUserView, type CreateAdminResponse } from "@/lib/admin.contracts";
import { fbool, freq, fstr, run, ValidationError } from "@/lib/mutate";

function role(v: string | undefined): AdminRole | undefined {
  if (v === undefined) return undefined;
  if (!(ADMIN_ROLES as readonly string[]).includes(v)) throw new ValidationError("Unknown role");
  return v as AdminRole;
}

const secret = (r: unknown) => {
  const x = r as CreateAdminResponse;
  return { email: x.admin.email, temporaryPassword: x.temporaryPassword };
};

export async function createAdmin(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<CreateAdminResponse>(`${ADMIN_API}/admins`, { method: "POST", body: { email: freq(fd, "email").toLowerCase(), name: freq(fd, "name"), role: role(freq(fd, "role")) } }),
    "Admin created — share the temporary password over a secure channel. It is shown only once.",
    { data: secret },
  );
}

export async function updateAdmin(adminId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () =>
      api<AdminUserView>(`${ADMIN_API}/admins/${encodeURIComponent(adminId)}`, {
        method: "PATCH",
        body: { name: fstr(fd, "name"), role: role(fstr(fd, "role")), active: fbool(fd, "active") },
      }),
    "Admin updated",
  );
}

export async function resetAdminPassword(adminId: string): Promise<ActionState> {
  return run(
    () => api<CreateAdminResponse>(`${ADMIN_API}/admins/${encodeURIComponent(adminId)}/reset-password`, { method: "POST" }),
    "Password reset — the admin must change it at next sign-in. Shown only once.",
    { data: secret },
  );
}
