"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { AdjustmentResponse, AdminLiveEvent, CreateEventRequest, DailyLadderView } from "@/lib/admin.contracts";
import { fdate, fint, fnum, freason, freq, fstr, run, ValidationError } from "@/lib/mutate";
import { chips } from "@/lib/format";

export async function updateLadder(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => {
    const ladder: number[] = [];
    for (let i = 1; i <= 14; i++) {
      const v = fint(fd, `day${i}`);
      if (v === undefined) break;
      if (v < 1 || v > 1_000_000) throw new ValidationError(`Day ${i}: 1 – 1,000,000 chips`);
      ladder.push(v);
    }
    if (ladder.length < 3) throw new ValidationError("The ladder needs 3–14 consecutive days (leave trailing days blank)");
    return api<DailyLadderView>(`${ADMIN_API}/rewards/daily`, { method: "PUT", body: { ladder, reason: freason(fd) } });
  }, "Daily reward ladder saved");
}

export async function resetLadder(defaults: number[], _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<DailyLadderView>(`${ADMIN_API}/rewards/daily`, { method: "PUT", body: { ladder: defaults, reason: freason(fd) } }),
    "Ladder reset to defaults",
  );
}

export async function grantReward(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => {
      const amount = fint(fd, "amount");
      if (!amount || amount < 1 || amount > 1_000_000) throw new ValidationError("Amount must be 1 – 1,000,000 chips");
      return api<AdjustmentResponse>(`${ADMIN_API}/rewards/grant`, {
        method: "POST",
        body: { userId: freq(fd, "userId"), amount, reason: freason(fd), idempotencyKey: freq(fd, "idempotencyKey") },
      });
    },
    (r) => {
      const x = r as AdjustmentResponse;
      return `${x.duplicate ? "Already granted (replay)" : "Reward granted"} · balance ${chips(x.balance)}`;
    },
  );
}

export async function createEvent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => {
    const startsAt = fdate(fd, "startsAt");
    const endsAt = fdate(fd, "endsAt");
    if (!startsAt || !endsAt) throw new ValidationError("Start and end are required");
    const effects: CreateEventRequest["effects"] = {};
    const xp = fnum(fd, "xpMultiplier");
    const mc = fnum(fd, "missionChipMultiplier");
    const rf = fint(fd, "royalFlushBonusChips");
    if (xp !== undefined) effects.xpMultiplier = xp;
    if (mc !== undefined) effects.missionChipMultiplier = mc;
    if (rf !== undefined) effects.royalFlushBonusChips = rf;
    if (!Object.keys(effects).length) throw new ValidationError("Set at least one effect");
    const body: CreateEventRequest = {
      title: freq(fd, "title"),
      description: freq(fd, "description"),
      startsAt: Date.parse(startsAt),
      endsAt: Date.parse(endsAt),
      effects,
      reason: fstr(fd, "reason"),
    };
    if (body.endsAt <= body.startsAt) throw new ValidationError("End must be after start");
    return api<AdminLiveEvent>(`${ADMIN_API}/events`, { method: "POST", body });
  }, "Event created");
}

export async function endEvent(eventId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<AdminLiveEvent>(`${ADMIN_API}/events/${encodeURIComponent(eventId)}/end`, { method: "POST", body: { reason: freason(fd) } }),
    "Event ended",
  );
}
