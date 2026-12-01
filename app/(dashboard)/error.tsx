"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/ui/button";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error && typeof error === "object" && "digest" in error ? String((error as { digest: unknown }).digest) : null;
  return (
    <div role="alert" className="mx-auto mt-10 max-w-lg rounded-xl border border-coral/40 bg-coral/5 p-6 text-center">
      <p className="font-display text-xl text-coral">Something went wrong</p>
      <p className="mt-2 text-sm text-muted">
        The page failed to render. The backend may be unreachable or returned an unexpected response.
      </p>
      {digest && <p className="mt-2 font-mono text-xs text-subtle">Ref: {digest}</p>}
      <button type="button" onClick={() => retry()} className={buttonClass("outline", "md", "mt-4")}>
        Try again
      </button>
    </div>
  );
}
