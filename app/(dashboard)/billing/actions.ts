"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { BillingSyncResponse } from "@/lib/admin.contracts";
import { freq, run } from "@/lib/mutate";
import { chips } from "@/lib/format";

export async function resyncBilling(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const userId = freq(fd, "userId");
  return run(
    () => api<BillingSyncResponse>(`${ADMIN_API}/billing/users/${encodeURIComponent(userId)}/sync`, { method: "POST" }),
    (r) => {
      const x = r as BillingSyncResponse;
      return `Re-synced with the store · granted ${chips(x.granted)} chips · VIP ${x.vip.active ? "active" : "inactive"}`;
    },
  );
}
