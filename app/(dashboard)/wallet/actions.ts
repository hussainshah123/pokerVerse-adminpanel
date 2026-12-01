"use server";

import { api } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import type { AdjustmentResponse } from "@/lib/admin.contracts";
import { fint, freason, freq, run, ValidationError } from "@/lib/mutate";
import { chips } from "@/lib/format";

const KEY_RE = /^[A-Za-z0-9_.:-]{8,100}$/;

export async function adjustWallet(userId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return run(
    () => {
      const amount = fint(fd, "amount");
      if (!amount) throw new ValidationError("Amount must be a non-zero whole number");
      if (Math.abs(amount) > 10_000_000) throw new ValidationError("|amount| must be ≤ 10,000,000");
      const direction = fd.get("direction") === "debit" ? -1 : 1;
      const idempotencyKey = freq(fd, "idempotencyKey");
      if (!KEY_RE.test(idempotencyKey)) throw new ValidationError("Invalid idempotency key");
      return api<AdjustmentResponse>(`${ADMIN_API}/wallet/adjustments`, {
        method: "POST",
        body: { userId, amount: Math.abs(amount) * direction, reason: freason(fd), idempotencyKey },
      });
    },
    (r) => {
      const x = r as AdjustmentResponse;
      return `${x.duplicate ? "Already applied (idempotent replay)" : "Adjustment posted"} · new balance ${chips(x.balance)}`;
    },
  );
}
