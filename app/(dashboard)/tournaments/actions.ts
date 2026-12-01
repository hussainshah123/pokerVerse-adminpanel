"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { AdminTournamentItem, CreateTournamentRequest } from "@/lib/admin.contracts";
import { fbool, fdate, fint, freason, freq, fstr, run, ValidationError } from "@/lib/mutate";

export async function createTournament(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let created: AdminTournamentItem | null = null;
  const state = await run(async () => {
    const startsAtIso = fdate(fd, "startsAt");
    if (!startsAtIso) throw new ValidationError("Start time is required");
    const structure = freq(fd, "structure") as CreateTournamentRequest["structure"];
    const tableSize = fint(fd, "tableSize");
    const body: CreateTournamentRequest = {
      name: freq(fd, "name"),
      buyIn: fint(fd, "buyIn") ?? 0,
      startingStack: fint(fd, "startingStack") ?? 10_000,
      structure,
      startsAt: Date.parse(startsAtIso),
      minPlayers: fint(fd, "minPlayers") ?? 2,
      maxPlayers: fint(fd, "maxPlayers") ?? 90,
      guarantee: fint(fd, "guarantee"),
      tableSize: tableSize === 6 ? 6 : 9,
      lateRegLevels: fint(fd, "lateRegLevels"),
      reEntry: fbool(fd, "reEntry"),
      registrationOpensMinutes: fint(fd, "registrationOpensMinutes"),
      notifyPlayers: fbool(fd, "notifyPlayers"),
      announcement: fstr(fd, "announcement"),
    };
    if (body.announcement !== undefined && (body.announcement.length < 3 || body.announcement.length > 200)) {
      throw new ValidationError("Notification message must be 3–200 characters");
    }
    if (body.minPlayers > body.maxPlayers) throw new ValidationError("Min players must be ≤ max players");
    created = await api<AdminTournamentItem>(`${ADMIN_API}/tournaments`, { method: "POST", body });
  }, () => {
    const n = (created as AdminTournamentItem | null)?.notified ?? 0;
    return n > 0 ? `Tournament scheduled — announced to ${n.toLocaleString("en-US")} players` : "Tournament scheduled";
  });
  if (state?.ok && created) redirect(`/tournaments/${(created as AdminTournamentItem).tournamentId}`);
  return state;
}

export async function cancelTournament(tournamentId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api(`${ADMIN_API}/tournaments/${encodeURIComponent(tournamentId)}/cancel`, { method: "POST", body: { reason: freason(fd) } }),
    "Tournament cancelled — entries refunded",
  );
}

