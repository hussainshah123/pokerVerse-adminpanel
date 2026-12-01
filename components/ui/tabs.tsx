import Link from "next/link";
import { cn } from "@/lib/cn";

/** URL-driven tabs (?tab=…) — server rendered, no client state. */
export function Tabs({
  tabs,
  active,
  basePath,
  param = "tab",
  preserve,
}: {
  tabs: Array<{ id: string; label: string; count?: number | string }>;
  active: string;
  basePath: string;
  param?: string;
  preserve?: Record<string, string | undefined>;
}) {
  return (
    <nav aria-label="Sections" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => {
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(preserve ?? {})) if (v) sp.set(k, v);
        sp.set(param, t.id);
        const isActive = t.id === active;
        return (
          <Link
            key={t.id}
            href={`${basePath}?${sp.toString()}`}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors",
              isActive ? "border-gold text-gold" : "border-transparent text-muted hover:text-ivory",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 rounded-full bg-panel-2 px-1.5 py-px font-mono text-[10px] text-muted">{t.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
