"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { PlayerActionResponse, SuspendPlayerRequest } from "@/lib/admin.contracts";
import { fint, freason, freq, fstr, run } from "@/lib/mutate";

const p = (userId: string, action: string) => `${ADMIN_API}/players/${encodeURIComponent(userId)}/${action}`;
type Category = SuspendPlayerRequest["category"];

export async function suspendPlayer(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () =>
      api<PlayerActionResponse>(p(userId, "suspend"), {
        method: "POST",
        body: { reason: freason(fd), durationHours: fint(fd, "durationHours") ?? 24, category: (fstr(fd, "category") as Category) ?? "OTHER" },
      }),
    "Player suspended",
  );
}

export async function banPlayer(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<PlayerActionResponse>(p(userId, "ban"), { method: "POST", body: { reason: freason(fd), category: (fstr(fd, "category") as Category) ?? "OTHER" } }),
    "Player banned",
  );
}

export async function unsuspendPlayer(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api<PlayerActionResponse>(p(userId, "unsuspend"), { method: "POST", body: { reason: freason(fd) } }), "Suspension lifted");
}

export async function forceLogout(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api<PlayerActionResponse>(p(userId, "logout"), { method: "POST", body: { reason: freason(fd) } }), "All sessions revoked");
}

export async function resetUsername(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<PlayerActionResponse>(p(userId, "reset-username"), { method: "POST", body: { reason: freason(fd) } }),
    (r) => `Username reset to ${(r as PlayerActionResponse).username ?? "a generated name"}`,
  );
}

export async function addNote(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(p(userId, "notes"), { method: "POST", body: { text: freq(fd, "text") } }), "Note added");
}
