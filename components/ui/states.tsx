import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ title = "Nothing here yet", children, className }: { title?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center", className)}>
      <span aria-hidden className="text-2xl text-gold-dim">♠</span>
      <p className="text-sm font-medium text-ivory">{title}</p>
      {children && <div className="max-w-md text-xs text-muted">{children}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  title,
}: {
  error: { status: number; message: string; code?: string };
  title?: string;
}) {
  const forbidden = error.status === 403;
  const notFound = error.status === 404;
  return (
    <div role="alert" className="rounded-lg border border-coral/40 bg-coral/5 px-4 py-4 text-sm">
      <p className="font-semibold text-coral">
        {title ?? (forbidden ? "You don't have permission to view this" : notFound ? "Not found" : "Couldn't load data")}
      </p>
      <p className="mt-1 text-muted">
        {error.message}
        {error.code && <span className="ml-2 font-mono text-xs text-subtle">[{error.code}]</span>}
        <span className="ml-2 font-mono text-xs text-subtle">HTTP {error.status}</span>
      </p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-panel-2", className)} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-56" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
