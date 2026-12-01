"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { buttonClass } from "@/components/ui/button";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<ActionState, FormData>(loginAction, null);
  const expired = params.get("expired") === "1";
  return (
    <form action={action} className="space-y-4" noValidate={false}>
      <input type="hidden" name="next" value={params.get("next") ?? "/"} />
      {expired && !state && (
        <p role="status" className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
          Your session expired. Please sign in again.
        </p>
      )}
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" placeholder="you@pokerverse.app" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state && !state.ok && (
        <p role="alert" className="rounded-md border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "w-full h-10")}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
