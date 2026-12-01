"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavItem } from "@/lib/nav";
import { cn } from "@/lib/cn";
import { NavIcon } from "./icons";

type AdminLite = { name: string; email: string; role: string; mustChangePassword: boolean };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function ShellChrome({
  admin,
  nav,
  logoutAction,
  apiHost,
}: {
  admin: AdminLite;
  nav: NavItem[];
  logoutAction: () => Promise<void>;
  apiHost: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Temporary passwords (dev bootstrap admin, invited / reset admins) must be
  // changed before the console is usable.
  useEffect(() => {
    if (admin.mustChangePassword && !isActive(pathname, "/account")) router.replace("/account?mustChange=1");
  }, [admin.mustChangePassword, pathname, router]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Consecutive runs of the same group, keeping the module order of NAV.
  const groups: Array<[string, NavItem[]]> = [];
  for (const n of nav) {
    const last = groups[groups.length - 1];
    if (last && last[0] === n.group) last[1].push(n);
    else groups.push([n.group, [n]]);
  }
  const current = [...nav, { href: "/account", label: "My account" } as NavItem].find((n) => isActive(pathname, n.href));

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside
        id="sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-ink/95 backdrop-blur transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Primary"
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-royal to-emerald-deep text-gold shadow-[0_0_0_1px_rgb(215_180_106/0.35)]">
            ♠
          </span>
          <div className="leading-tight">
            <p className="font-display text-[15px] font-semibold text-ivory">PokerVerse</p>
            <p className="text-[10px] tracking-[0.2em] text-gold-dim uppercase">Operations</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {groups.map(([group, items]) => (
            <div key={group} className="mb-3">
              <p className="px-2 pb-1 text-[10px] font-medium tracking-[0.16em] text-subtle uppercase">{group}</p>
              <ul className="space-y-0.5">
                {items.map((n) => {
                  const active = isActive(pathname, n.href);
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                          active
                            ? "bg-emerald-deep/70 text-gold shadow-[inset_2px_0_0_0_#d7b46a]"
                            : "text-muted hover:bg-panel-2 hover:text-ivory",
                        )}
                      >
                        <NavIcon name={n.icon} />
                        {n.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-panel-2",
              isActive(pathname, "/account") && "bg-emerald-deep/60",
            )}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-royal font-semibold text-gold uppercase">
              {admin.name.slice(0, 1)}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm text-ivory">{admin.name}</span>
              <span className="block truncate text-[11px] text-muted">{admin.role.replace("_", " ")}</span>
            </span>
          </Link>
          <form action={logoutAction} className="mt-2">
            <button type="submit" className="w-full rounded-md border border-line-strong px-2 py-1.5 text-xs text-muted hover:border-coral/50 hover:text-coral">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-midnight/85 px-4 backdrop-blur lg:px-6">
        <button
          type="button"
          className="rounded-md border border-line-strong p-1.5 text-muted hover:text-ivory lg:hidden"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen((o) => !o)}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <p className="truncate text-sm text-muted">
          <span className="text-subtle">Console /</span> <span className="text-ivory">{current?.label ?? "Dashboard"}</span>
        </p>
        <div className="ml-auto flex items-center gap-3 text-xs">
          <span className="hidden items-center gap-1.5 rounded-full border border-line-strong px-2.5 py-1 text-muted md:inline-flex" title="Backend">
            <span className="live-dot size-1.5 rounded-full bg-teal" aria-hidden />
            {apiHost}
          </span>
          <span className="hidden text-muted sm:inline">{admin.email}</span>
        </div>
      </header>
      {admin.mustChangePassword && !isActive(pathname, "/account") && (
        <div role="alert" className="border-b border-amber/40 bg-amber/10 px-4 py-2 text-sm text-amber lg:px-6">
          You are using a temporary password.{" "}
          <Link href="/account" className="font-semibold underline">
            Change it now
          </Link>{" "}
          before continuing.
        </div>
      )}
    </>
  );
}
