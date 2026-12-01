"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";

export interface ClientColumn {
  header: string;
  align?: "left" | "right" | "center";
  sortable: boolean;
  className?: string;
}

export interface ClientRow {
  key: string;
  cells: ReactNode[];
  sort: Array<string | number | null>;
  href?: string;
}

export function SortableTable({
  columns,
  rows,
  dense,
  caption,
}: {
  columns: ClientColumn[];
  rows: ClientRow[];
  dense?: boolean;
  caption?: string;
}) {
  const router = useRouter();
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const { col, dir } = sort;
    return [...rows].sort((a, b) => {
      const x = a.sort[col];
      const y = b.sort[col];
      if (x === y) return 0;
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
      return String(x).localeCompare(String(y), undefined, { numeric: true }) * dir;
    });
  }, [rows, sort]);

  const toggle = (col: number) =>
    setSort((s) => (s?.col === col ? (s.dir === 1 ? { col, dir: -1 } : null) : { col, dir: 1 }));

  const pad = dense ? "px-3 py-1.5" : "px-3 py-2.5";

  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c, i) => {
              const active = sort?.col === i;
              const ariaSort = active ? (sort!.dir === 1 ? "ascending" : "descending") : "none";
              return (
                <th
                  key={i}
                  scope="col"
                  aria-sort={c.sortable ? ariaSort : undefined}
                  className={cn(
                    "sticky top-0 border-b border-line bg-panel text-[11px] font-medium tracking-wider text-muted uppercase",
                    pad,
                    c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left",
                    c.className,
                  )}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggle(i)}
                      className={cn("inline-flex items-center gap-1 uppercase hover:text-ivory", active && "text-gold")}
                    >
                      {c.header}
                      <span aria-hidden className="text-[9px]">
                        {active ? (sort!.dir === 1 ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr
              key={r.key}
              className={cn("group transition-colors hover:bg-emerald-deep/25", r.href && "cursor-pointer")}
              onClick={
                r.href
                  ? (e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest("a,button,input,select,textarea,label,dialog")) return;
                      router.push(r.href!);
                    }
                  : undefined
              }
            >
              {r.cells.map((cell, i) => {
                const c = columns[i];
                return (
                  <td
                    key={i}
                    className={cn(
                      "border-b border-line/70 align-middle text-ivory/90",
                      pad,
                      c?.align === "right" ? "text-right tabular-nums" : c?.align === "center" ? "text-center" : "text-left",
                      c?.className,
                    )}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
