import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { AdminPlayerListItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Badge, PlatformBadge, SignupMethodBadge, StatusBadge } from "@/components/ui/badge";
import { chips, date, dateTime, num } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { METHOD_OPTIONS, opt, PLATFORM_OPTIONS, YES_NO } from "@/lib/options";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { CountryCell } from "@/components/country";

export const metadata: Metadata = { title: "Players" };

export default async function PlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const res = await tryApi<Page<AdminPlayerListItem>>(`${ADMIN_API}/players`, {
    query: {
      q: str(sp, "q"),
      platform: str(sp, "platform"),
      method: str(sp, "method"),
      status: str(sp, "status"),
      guest: str(sp, "guest"),
      vip: str(sp, "vip"),
      country: str(sp, "country"),
      sort: str(sp, "sort"),
      cursor: str(sp, "cursor"),
      limit: 50,
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Players"
        title="Player directory"
        description="Search by username, email, player id (PV-…) or user id. Platform and sign-up method come from the device that created the account."
      />
      <Card>
        <FilterBar
          path="/players"
          values={params}
          fields={[
            { type: "search", name: "q", label: "Search", placeholder: "username, email, PV-XXXXXX, user id" },
            { type: "select", name: "platform", label: "Platform", options: PLATFORM_OPTIONS },
            { type: "select", name: "method", label: "Sign-up method", options: METHOD_OPTIONS },
            { type: "select", name: "status", label: "Status", options: opt(["ACTIVE", "SUSPENDED", "BANNED", "DELETED"]) },
            { type: "select", name: "guest", label: "Guest", options: YES_NO, allLabel: "Any" },
            { type: "select", name: "vip", label: "VIP", options: YES_NO, allLabel: "Any" },
            { type: "select", name: "country", label: "Country", options: COUNTRY_OPTIONS },
            {
              type: "select",
              name: "sort",
              label: "Sort",
              allLabel: "Newest",
              options: [
                { value: "lastSeenAt", label: "Last seen" },
                { value: "balance", label: "Balance" },
              ],
            },
          ]}
        />
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <>
            <DataTable
              caption="Players"
              rows={res.data.items}
              rowKey={(r) => r.userId}
              rowHref={(r) => `/players/${r.userId}`}
              empty="No players match these filters"
              columns={[
                {
                  header: "Player",
                  sort: (r) => r.username.toLowerCase(),
                  cell: (r) => (
                    <div className="flex items-center gap-2">
                      <span
                        className={`size-2 shrink-0 rounded-full ${r.online ? "live-dot bg-teal" : "bg-line-strong"}`}
                        title={r.online ? "Online" : "Offline"}
                        aria-label={r.online ? "Online" : "Offline"}
                      />
                      <div className="min-w-0">
                        <Link href={`/players/${r.userId}`} className="font-medium text-ivory hover:text-gold">
                          {r.username}
                        </Link>
                        <p className="truncate font-mono text-[11px] text-subtle">
                          {r.playerId}
                          {r.email ? ` · ${r.email}` : ""}
                        </p>
                      </div>
                    </div>
                  ),
                },
                { header: "Platform", sort: (r) => r.signupPlatform, cell: (r) => <PlatformBadge platform={r.signupPlatform} /> },
                {
                  header: "Signed up with",
                  sort: (r) => r.signupMethod,
                  cell: (r) => (
                    <div className="flex flex-wrap items-center gap-1">
                      <SignupMethodBadge method={r.signupMethod} />
                      {r.linkedMethods.length > 0 && (
                        <span className="text-[11px] text-subtle" title={r.linkedMethods.map((l) => l.method).join(", ")}>
                          → {r.linkedMethods.map((l) => l.method.toLowerCase()).join(", ")}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  header: "Status",
                  sort: (r) => r.status,
                  cell: (r) => (
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={r.status} />
                      {r.vip && <Badge tone="gold">VIP</Badge>}
                      {r.isGuest && <Badge>Guest</Badge>}
                    </div>
                  ),
                },
                { header: "Lvl", align: "right", sort: (r) => r.level, cell: (r) => num(r.level) },
                { header: "Balance", align: "right", sort: (r) => r.balance, cell: (r) => <span className="font-mono">{chips(r.balance)}</span> },
                {
                  header: "Country",
                  sort: (r) => r.country,
                  cell: (r) => (
                    <CountryCell
                      country={r.country}
                      source={r.countrySource}
                      seen={r.countriesSeen}
                      profileCountry={!!r.country && r.country !== r.lastCountry && r.country !== r.signupCountry}
                    />
                  ),
                },
                {
                  header: "Last seen",
                  sort: (r) => r.lastSeenAt ?? 0,
                  cell: (r) => (
                    <div className="text-xs">
                      <p>{dateTime(r.lastSeenAt)}</p>
                      {r.lastLoginPlatform && (
                        <p className="text-subtle">
                          via {r.lastLoginPlatform.toLowerCase()}
                          {r.lastLoginAppVersion ? ` v${r.lastLoginAppVersion}` : ""}
                        </p>
                      )}
                    </div>
                  ),
                },
                { header: "Joined", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{date(r.createdAt)}</span> },
              ]}
            />
            <CursorPagination path="/players" params={params} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
          </>
        )}
      </Card>
    </>
  );
}
