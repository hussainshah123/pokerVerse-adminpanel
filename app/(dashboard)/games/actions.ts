"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { CloseTableResponse, KickPlayerResponse } from "@/lib/admin.contracts";
import { freason, freq, fstr, run } from "@/lib/mutate";
import { num } from "@/lib/format";

const t = (id: string, a: string) => `${ADMIN_API}/tables/${encodeURIComponent(id)}/${a}`;

export async function closeTable(tableId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const mode = fstr(fd, "mode") === "NOW" ? "NOW" : "AFTER_HAND";
  let closed = false;
  const state = await run(
    async () => {
      const r = await api<CloseTableResponse>(t(tableId, "close"), { method: "POST", body: { mode, reason: freason(fd) } });
      closed = r.closed && !r.pending;
      return r;
    },
    (r) => {
      const x = r as CloseTableResponse;
      return x.pending ? "Table will close after the current hand" : `Table closed · ${num(x.cashedOut)} chips returned to wallets`;
    },
  );
  // The table no longer exists: go back to the list instead of a 404.
  if (state?.ok && closed) redirect("/games");
  return state;
}

export async function kickPlayer(tableId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => api<KickPlayerResponse>(t(tableId, "kick"), { method: "POST", body: { userId: freq(fd, "userId"), reason: freason(fd) } }),
    (r) => {
      const x = r as KickPlayerResponse;
      return x.cashOutPending ? "Player removed — chips return after the hand" : `Player removed · ${num(x.cashedOut)} chips returned`;
    },
  );
}
