import type { AdminPermission } from "./admin.contracts";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Any of these grants visibility. Empty = everyone. */
  anyOf: AdminPermission[];
  group: "Overview" | "Players" | "Game" | "Economy" | "Competition" | "Engagement" | "Trust & Safety" | "Insights" | "System";
}

/** Sidebar order follows the module list (1 → 15). */
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard", anyOf: ["dashboard.read"], group: "Overview" },
  { href: "/players", label: "Players", icon: "players", anyOf: ["players.read"], group: "Players" },
  { href: "/games", label: "Live games", icon: "live", anyOf: ["tables.read"], group: "Game" },
  { href: "/tables", label: "Table config", icon: "tables", anyOf: ["tables.read"], group: "Game" },
  { href: "/wallet", label: "Wallet & ledger", icon: "wallet", anyOf: ["wallet.read"], group: "Economy" },
  { href: "/billing", label: "Billing", icon: "billing", anyOf: ["billing.read"], group: "Economy" },
  { href: "/tournaments", label: "Tournaments", icon: "trophy", anyOf: ["tournaments.read"], group: "Competition" },
  { href: "/clubs", label: "Clubs", icon: "clubs", anyOf: ["clubs.read"], group: "Engagement" },
  { href: "/rewards", label: "Rewards & events", icon: "gift", anyOf: ["rewards.read"], group: "Engagement" },
  { href: "/content", label: "Content", icon: "content", anyOf: ["content.read"], group: "Engagement" },
  { href: "/moderation", label: "Moderation", icon: "shield", anyOf: ["moderation.read"], group: "Trust & Safety" },
  { href: "/support", label: "Support", icon: "support", anyOf: ["support.read"], group: "Trust & Safety" },
  { href: "/analytics", label: "Analytics", icon: "chart", anyOf: ["analytics.read"], group: "Insights" },
  { href: "/settings", label: "System settings", icon: "settings", anyOf: ["settings.read"], group: "System" },
  { href: "/admins", label: "Admins & audit", icon: "key", anyOf: ["admins.manage", "audit.read"], group: "System" },
];

export function visibleNav(permissions: readonly string[]): NavItem[] {
  return NAV.filter((n) => n.anyOf.length === 0 || n.anyOf.some((p) => permissions.includes(p)));
}
