import type { ReactNode } from "react";
import Link from "next/link";

export function PageHeader({
  title,
  description,
  actions,
  back,
  eyebrow,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-xs text-muted hover:text-gold">
            <span aria-hidden>←</span> {back.label}
          </Link>
        )}
        {eyebrow && <div className="mb-1 text-[11px] tracking-[0.18em] text-gold-dim uppercase">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ivory">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
