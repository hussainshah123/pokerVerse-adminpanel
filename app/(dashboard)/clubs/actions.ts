"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { freason, run } from "@/lib/mutate";

const c = (clubId: string) => `${ADMIN_API}/clubs/${encodeURIComponent(clubId)}`;

export async function deleteClub(clubId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const state = await run(() => api(`${c(clubId)}/delete`, { method: "POST", body: { reason: freason(fd) } }), "Club deleted");
  if (state?.ok) redirect("/clubs");
  return state;
}

export async function removeMember(clubId: string, userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api(`${c(clubId)}/members/${encodeURIComponent(userId)}/remove`, { method: "POST", body: { reason: freason(fd) } }),
    "Member removed",
  );
}

export async function clearPin(clubId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(`${c(clubId)}/pin/clear`, { method: "POST", body: { reason: freason(fd) } }), "Pinned message cleared");
}

export async function deleteMessage(clubId: string, messageId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api(`${c(clubId)}/messages/${encodeURIComponent(messageId)}/delete`, { method: "POST", body: { reason: freason(fd) } }),
    "Message deleted",
  );
}
