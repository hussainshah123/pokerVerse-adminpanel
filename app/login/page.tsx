import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="felt-glow grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-gradient-to-br from-emerald-royal to-emerald-deep text-2xl text-gold shadow-[0_0_0_1px_rgb(215_180_106/0.4),0_10px_40px_-10px_rgb(23_91_72/0.8)]">
            ♠
          </span>
          <h1 className="font-display text-2xl font-semibold text-ivory">PokerVerse Operations</h1>
          <p className="mt-1 text-sm text-muted">Restricted area — authorized staff only</p>
        </div>
        <div className="rounded-xl border border-line bg-panel/90 p-6 shadow-2xl">
          <Suspense fallback={<div className="h-56" aria-busy="true" />}>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-4 text-center text-[11px] text-subtle">All actions are recorded in the audit log.</p>
      </div>
    </main>
  );
}
