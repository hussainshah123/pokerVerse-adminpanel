"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type ToastItem = { id: number; message: string; tone: "success" | "error" | "info" };
const EVENT = "pv-admin-toast";
let seq = 0;

export function toast(message: string, tone: ToastItem["tone"] = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastItem>(EVENT, { detail: { id: ++seq, message, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const onToast = (e: Event) => {
      const t = (e as CustomEvent<ToastItem>).detail;
      setItems((xs) => [...xs.slice(-3), t]);
      window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), 5000);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-2xl backdrop-blur",
            t.tone === "success" && "border-teal/40 bg-[#0d2622]/95 text-ivory",
            t.tone === "error" && "border-coral/50 bg-[#2a1312]/95 text-ivory",
            t.tone === "info" && "border-gold/40 bg-panel/95 text-ivory",
          )}
        >
          <div className="flex items-start gap-2">
            <span aria-hidden className={cn(t.tone === "success" ? "text-teal" : t.tone === "error" ? "text-coral" : "text-gold")}>
              {t.tone === "success" ? "✓" : t.tone === "error" ? "!" : "•"}
            </span>
            <p className="flex-1">{t.message}</p>
            <button
              type="button"
              aria-label="Dismiss"
              className="text-muted hover:text-ivory"
              onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))}
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
