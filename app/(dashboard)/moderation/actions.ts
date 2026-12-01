"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { ModerationAction } from "@/lib/types";
import { fint, freq, fstr, run, ValidationError } from "@/lib/mutate";

const ACTIONS: ModerationAction[] = ["DISMISS", "WARN", "SUSPEND", "BAN"];

export async function resolveCase(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => {
      const action = freq(fd, "action") as ModerationAction;
      if (!ACTIONS.includes(action)) throw new ValidationError("Pick an action");
      const reason = fstr(fd, "playerReason");
      if (action !== "DISMISS" && (!reason || reason.length < 5)) throw new ValidationError("A player-facing reason (5+ chars) is required for WARN / SUSPEND / BAN");
      const durationHours = fint(fd, "durationHours");
      if (action === "SUSPEND" && !durationHours) throw new ValidationError("Duration is required for SUSPEND");
      return api<{ action: string; reportsResolved: number }>(`${ADMIN_API}/moderation/users/${encodeURIComponent(userId)}/resolve`, {
        method: "POST",
        body: {
          action,
          category: freq(fd, "category"),
          reason: action === "DISMISS" ? undefined : reason,
          durationHours: action === "SUSPEND" ? durationHours : undefined,
          note: fstr(fd, "note"),
        },
      });
    },
    (r) => {
      const x = r as { action: string; reportsResolved: number };
      return `${x.action}: ${x.reportsResolved} report(s) resolved`;
    },
  );
}

export async function liftSuspension(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api(`${ADMIN_API}/moderation/users/${encodeURIComponent(userId)}/unsuspend`, { method: "POST", body: { note: fstr(fd, "reason") ?? "" } }),
    "Suspension lifted",
  );
}

export async function decideAppeal(appealId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => {
      const decision = freq(fd, "decision");
      if (decision !== "UPHOLD" && decision !== "OVERTURN") throw new ValidationError("Pick a decision");
      const response = freq(fd, "response");
      if (response.length < 5) throw new ValidationError("Response must be at least 5 characters");
      return api(`${ADMIN_API}/moderation/appeals/${encodeURIComponent(appealId)}/decide`, { method: "POST", body: { decision, response } });
    },
    "Appeal decided — the player has been notified",
  );
}
