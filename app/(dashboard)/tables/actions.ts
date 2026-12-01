"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { AdminTableListItem, CreateTableTemplateRequest, TableDesignView, TableTemplateView } from "@/lib/admin.contracts";
import { fbool, fint, fjson, freq, fstr, run, ValidationError } from "@/lib/mutate";

function readTemplate(fd: FormData): CreateTableTemplateRequest {
  const maxSeats = fint(fd, "maxSeats");
  if (maxSeats !== 2 && maxSeats !== 6 && maxSeats !== 9) throw new ValidationError("Seats must be 2, 6 or 9");
  const smallBlind = fint(fd, "smallBlind") ?? 0;
  const bigBlind = fint(fd, "bigBlind") ?? smallBlind * 2;
  const minBuyIn = fint(fd, "minBuyIn") ?? 0;
  const maxBuyIn = fint(fd, "maxBuyIn") ?? 0;
  if (bigBlind !== smallBlind * 2) throw new ValidationError("Big blind must be exactly 2 × small blind");
  if (minBuyIn < bigBlind * 20) throw new ValidationError("Min buy-in must be at least 20 big blinds");
  if (maxBuyIn < minBuyIn) throw new ValidationError("Max buy-in must be ≥ min buy-in");
  return {
    name: freq(fd, "name"),
    maxSeats,
    smallBlind,
    bigBlind,
    minBuyIn,
    maxBuyIn,
    turnSeconds: fint(fd, "turnSeconds") ?? null,
    seeded: fbool(fd, "seeded"),
    enabled: fbool(fd, "enabled"),
    // Empty = automatic look (clears a previous design on edit).
    design: fjson<TableDesignView>(fd, "design") ?? null,
    reason: fstr(fd, "reason"),
  };
}

export async function createTemplate(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => api<TableTemplateView>(`${ADMIN_API}/table-templates`, { method: "POST", body: readTemplate(fd) }), (r) => `Table “${(r as TableTemplateView).name}” created${(r as TableTemplateView).seeded ? " and opened in the lobby" : ""}`);
}

export async function updateTemplate(templateId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<TableTemplateView>(`${ADMIN_API}/table-templates/${encodeURIComponent(templateId)}`, { method: "PATCH", body: readTemplate(fd) }),
    "Template updated — applies to tables opened from now on",
  );
}

export async function setTemplateEnabled(templateId: string, enabled: boolean, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () =>
      api<TableTemplateView>(`${ADMIN_API}/table-templates/${encodeURIComponent(templateId)}`, {
        method: "PATCH",
        body: { enabled, reason: fstr(fd, "reason") },
      }),
    enabled ? "Template enabled" : "Template disabled",
  );
}

export async function openFromTemplate(templateId: string): Promise<ActionState> {
  return run(
    () => api<AdminTableListItem>(`${ADMIN_API}/table-templates/${encodeURIComponent(templateId)}/open`, { method: "POST" }),
    (r) => `Opened table ${(r as AdminTableListItem).name}`,
  );
}
