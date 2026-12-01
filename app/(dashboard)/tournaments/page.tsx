import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminTournamentItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { chips, dateTime, num, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";

export const metadata: Metadata = { title: "Tournaments" };

const STATUS_TONE = { RUNNING: "teal", FINAL_TABLE: "teal", LATE_REGISTRATION: "gold", REGISTRATION: "gold", UPCOMING: "neutral", COMPLETED: "emerald", CANCELLED: "coral" } as const;

export default async function TournamentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const [admin, res] = await Promise.all([
    getAdmin(),
    tryApi<Page<AdminTournamentItem>>(`${ADMIN_API}/tournaments`, {
      query: { status: str(sp, "status"), type: str(sp, "type"), cursor: str(sp, "cursor"), limit: 50 },
    }),
  ]);
  return (
    <>
      <PageHeader
        eyebrow="Game"
        title="Tournaments"
        description="Sit & Go and scheduled multi-table tournaments."
        actions={
          can(admin, "tournaments.manage") ? (
            <Link href="/tournaments/new" className={buttonClass("primary")}>
              Schedule tournament
            </Link>
          ) : undefined
        }
      />
      <Card>
        <FilterBar
          path="/tournaments"
          values={params}
          fields={[
            { type: "select", name: "status", label: "Status", options: opt(["UPCOMING", "REGISTRATION", "LATE_REGISTRATION", "RUNNING", "FINAL_TABLE", "COMPLETED", "CANCELLED"]) },
            { type: "select", name: "type", label: "Type", options: opt(["SIT_AND_GO", "SCHEDULED"]) },
          ]}
        />
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <>
            <DataTable
              caption="Tournaments"
              rows={res.data.items}
              rowKey={(r) => r.tournamentId}
              rowHref={(r) => `/tournaments/${r.tournamentId}`}
              empty="No tournaments"
              columns={[
                {
                  header: "Tournament",
                  sort: (r) => r.name,
                  cell: (r) => (
                    <div>
                      <Link href={`/tournaments/${r.tournamentId}`} className="font-medium hover:text-gold">
                        {r.name}
                      </Link>
                      <p className="flex gap-1 pt-0.5">
                        <Badge tone={r.type === "SCHEDULED" ? "violet" : "neutral"}>{titleCase(r.type)}</Badge>
                        {r.createdByAdmin && <Badge tone="gold">Console</Badge>}
                      </p>
                    </div>
                  ),
                },
                { header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} tone={STATUS_TONE[r.status]} /> },
                { header: "Starts", sort: (r) => r.startsAt ?? r.startedAt ?? 0, cell: (r) => <span className="text-xs">{dateTime(r.startsAt ?? r.startedAt)}</span> },
                { header: "Buy-in", align: "right", sort: (r) => r.buyIn, cell: (r) => <span className="font-mono">{chips(r.buyIn)}</span> },
                { header: "Prize pool", align: "right", sort: (r) => r.prizePool, cell: (r) => <span className="font-mono text-gold">{chips(Math.max(r.prizePool, r.guarantee))}</span> },
                { header: "Players", align: "right", sort: (r) => r.entrants, cell: (r) => <span className="font-mono">{num(r.entrants)}/{num(r.maxPlayers)}</span> },
                { header: "Entries", align: "right", sort: (r) => r.entries, cell: (r) => num(r.entries) },
                { header: "Tables", align: "right", sort: (r) => r.tables, cell: (r) => num(r.tables) },
              ]}
            />
            <CursorPagination path="/tournaments" params={params} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
          </>
        )}
      </Card>
    </>
  );
}
