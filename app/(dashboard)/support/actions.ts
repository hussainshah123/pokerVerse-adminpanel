"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { AdminTicketStatus } from "@/lib/admin.contracts";
import { freq, fstr, run, ValidationError } from "@/lib/mutate";

const t = (id: string, a: string) => `${ADMIN_API}/support/tickets/${encodeURIComponent(id)}/${a}`;
const STATUSES: AdminTicketStatus[] = ["OPEN", "ANSWERED", "CLOSED"];

function status(v: string | undefined): AdminTicketStatus | undefined {
  if (v === undefined) return undefined;
  if (!STATUSES.includes(v as AdminTicketStatus)) throw new ValidationError("Invalid status");
  return v as AdminTicketStatus;
}

export async function replyTicket(ticketId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api(t(ticketId, "reply"), { method: "POST", body: { text: freq(fd, "text"), status: status(fstr(fd, "status")) } }), "Reply sent to the player");
}

export async function setTicketStatus(ticketId: string, next: AdminTicketStatus): Promise<ActionState> {
  return run(() => api(t(ticketId, "status"), { method: "POST", body: { status: status(next) } }), `Ticket marked ${next.toLowerCase()}`);
}

export async function assignTicket(ticketId: string, adminId: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const target = adminId ?? fstr(fd, "adminId") ?? null;
  return run(() => api(t(ticketId, "assign"), { method: "POST", body: { adminId: target } }), target ? "Ticket assigned" : "Ticket unassigned");
}
