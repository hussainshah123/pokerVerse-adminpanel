import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { AdminTableListItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { chips, dateTime, num, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";

export const metadata: Metadata = { title: "Live games" };

export default async function GamesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const res = await tryApi<Page<AdminTableListItem>>(`${ADMIN_API}/tables`, {
    query: { kind: str(sp, "kind"), status: str(sp, "status"), q: str(sp, "q"), cursor: str(sp, "cursor"), limit: 100 },
  });

  const items = res.ok ? res.data.items : [];
  const live = items.filter((t) => t.handInProgress).length;
  const seated = items.reduce((a, t) => a + t.humans, 0);
  const watching = items.reduce((a, t) => a + t.spectators, 0);

  return (
    <>
      <PageHeader
        eyebrow="Game"
        title="Live tables"
        description="Public table state only — hole cards are never exposed to the console."
      />
      {res.ok && (
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Open tables" value={num(res.data.total)} />
          <StatCard label="Hands in progress" value={num(live)} tone="teal" hint="on this page" />
          <StatCard label="Humans seated" value={num(seated)} tone="gold" />
          <StatCard label="Spectators" value={num(watching)} />
        </div>
      )}
      <Card>
        <FilterBar
          path="/games"
          values={params}
          fields={[
            { type: "search", name: "q", label: "Search", placeholder: "table name or id" },
            { type: "select", name: "kind", label: "Kind", options: opt(["CASH", "PRACTICE", "PRIVATE", "TOURNAMENT"]) },
            { type: "select", name: "status", label: "Status", options: opt(["WAITING", "PREFLOP", "FLOP", "TURN", "RIVER", "SHOWDOWN", "FINISHED"]) },
          ]}
        />
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <>
            <DataTable
              caption="Live tables"
              rows={res.data.items}
              rowKey={(r) => r.tableId}
              rowHref={(r) => `/games/${r.tableId}`}
              empty="No open tables"
              columns={[
                {
                  header: "Table",
                  sort: (r) => r.name,
                  cell: (r) => (
                    <div>
                      <Link href={`/games/${r.tableId}`} className="font-medium text-ivory hover:text-gold">
                        {r.name}
                      </Link>
                      <p className="font-mono text-[11px] text-subtle">{r.tableId}</p>
                    </div>
                  ),
                },
                { header: "Kind", sort: (r) => r.kind, cell: (r) => <Badge tone={r.kind === "CASH" ? "gold" : r.kind === "TOURNAMENT" ? "violet" : "neutral"}>{titleCase(r.kind)}</Badge> },
                { header: "Stakes", sort: (r) => r.bigBlind, cell: (r) => <span className="font-mono">{chips(r.smallBlind)}/{chips(r.bigBlind)}</span> },
                { header: "Buy-in", sort: (r) => r.minBuyIn, cell: (r) => <span className="font-mono text-xs">{chips(r.minBuyIn)}–{chips(r.maxBuyIn)}</span> },
                {
                  header: "Seats",
                  align: "right",
                  sort: (r) => r.seated,
                  cell: (r) => (
                    <span className="font-mono">
                      {r.seated}/{r.maxSeats}
                      {r.seated !== r.humans && <span className="ml-1 text-[11px] text-subtle">({r.humans} human)</span>}
                    </span>
                  ),
                },
                { header: "Watching", align: "right", sort: (r) => r.spectators, cell: (r) => num(r.spectators) },
                {
                  header: "State",
                  sort: (r) => r.status,
                  cell: (r) => (
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={r.handInProgress ? "LIVE" : r.status} />
                      {r.handInProgress && <Badge>{titleCase(r.status)}</Badge>}
                      {r.closing && <Badge tone="coral">Closing</Badge>}
                    </div>
                  ),
                },
                { header: "Hand #", align: "right", sort: (r) => r.handNumber, cell: (r) => num(r.handNumber) },
                { header: "Last activity", sort: (r) => r.lastActivityAt, cell: (r) => <span className="text-xs">{dateTime(r.lastActivityAt)}</span> },
              ]}
            />
            <CursorPagination path="/games" params={params} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
          </>
        )}
      </Card>
    </>
  );
}
