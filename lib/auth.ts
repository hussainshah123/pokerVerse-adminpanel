import "server-only";
import { cache } from "react";
import { api } from "./api";
import type { AdminIdentity, AdminPermission } from "./admin.contracts";

export const ADMIN_API = "/v1/admin";

/**
 * The signed-in admin, resolved once per request (React `cache`). A missing
 * or rejected token redirects to /login (via /logout, which clears the cookie).
 */
export const getAdmin = cache(async (): Promise<AdminIdentity> => {
  return api<AdminIdentity>(`${ADMIN_API}/auth/me`);
});

export function can(admin: Pick<AdminIdentity, "permissions">, ...perms: AdminPermission[]): boolean {
  return perms.every((p) => admin.permissions.includes(p));
}

export function canAny(admin: Pick<AdminIdentity, "permissions">, ...perms: AdminPermission[]): boolean {
  return perms.some((p) => admin.permissions.includes(p));
}
