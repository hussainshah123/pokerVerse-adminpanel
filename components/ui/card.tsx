import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-line bg-panel/90 shadow-[0_1px_0_0_rgb(215_180_106/0.06)_inset]",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold tracking-wide text-ivory">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "gold" | "teal" | "coral";
  icon?: ReactNode;
}) {
  const accent = {
    default: "from-emerald-royal/25",
    gold: "from-gold/15",
    teal: "from-teal/15",
    coral: "from-coral/15",
  }[tone];
  const valueTone = {
    default: "text-ivory",
    gold: "text-gold",
    teal: "text-teal",
    coral: "text-coral",
  }[tone];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-gradient-to-br to-panel p-4",
        accent,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium tracking-[0.12em] text-muted uppercase">{label}</p>
        {icon && <span className="text-gold-dim">{icon}</span>}
      </div>
      <p className={cn("mt-2 font-mono text-2xl font-semibold tabular-nums", valueTone)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function KeyValue({ items }: { items: Array<[ReactNode, ReactNode]> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
      {items.map(([k, v], i) => (
        <div key={i} className="flex min-w-0 items-baseline justify-between gap-3 border-b border-line/60 pb-2">
          <dt className="shrink-0 text-xs text-muted">{k}</dt>
          <dd className="min-w-0 truncate text-right text-ivory">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
