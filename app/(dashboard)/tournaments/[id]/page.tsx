import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminTournamentDetail } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { chips, dateTime, num, titleCase } from "@/lib/format";
import { cancelTournament } from "../actions";

export default async function TournamentDetailPage({ params }: PageProps<"/tournaments/[id]">) {
  const { id } = await params;
  const [admin, res] = await Promise.all([getAdmin(), tryApi<AdminTournamentDetail>(`${ADMIN_API}/tournaments/${encodeURIComponent(id)}`)]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Tournament" back={{ href: "/tournaments", label: "Tournaments" }} />
        <ErrorState error={res.error} />
      </>
    );
  }
  const t = res.data;
  const cancellable = t.status !== "COMPLETED" && t.status !== "CANCELLED";
  const standings = [...t.players].sort((a, b) => (b.stack ?? -1) - (a.stack ?? -1) || (a.place ?? 1e9) - (b.place ?? 1e9));

  return (
    <>
      <PageHeader
        back={{ href: "/tournaments", label: "Tournaments" }}
        eyebrow={<span className="font-mono">{t.tournamentId}</span>}
        title={t.name}
        description={
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge status={t.status} />
            <Badge tone="violet">{titleCase(t.type)}</Badge>
            <span className="text-xs">Starts {dateTime(t.startsAt)}</span>
            {t.startedAt && <span className="text-xs">· started {dateTime(t.startedAt)}</span>}
            {t.finishedAt && <span className="text-xs">· finished {dateTime(t.finishedAt)}</span>}
          </div>
        }
        actions={
          can(admin, "tournaments.manage") && cancellable ? (
            <ActionDialog
              action={cancelTournament.bind(null, t.tournamentId)}
              label="Cancel tournament"
              title={`Cancel ${t.name}`}
              description={`All ${num(t.entries)} entries are refunded to player wallets. This cannot be undone.`}
              danger
              requireReason
              confirmPhrase="CANCEL"
            />
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Buy-in" value={chips(t.buyIn)} />
        <StatCard label="Prize pool" value={chips(t.prizePool)} tone="gold" hint={t.guarantee ? `${chips(t.guarantee)} guaranteed` : undefined} />
        <StatCard label="Entrants" value={`${num(t.entrants)}/${num(t.maxPlayers)}`} hint={`min ${t.minPlayers} · ${num(t.entries)} entries`} tone="teal" />
        <StatCard label="Starting stack" value={chips(t.startingStack)} />
        <StatCard label="Level" value={num(t.currentLevel)} hint={`${t.blindLevels.length} levels`} />
        <StatCard label="Tables" value={num(t.tables)} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title={t.placements.length ? "Results" : "Standings"} className="xl:col-span-2">
          {t.placements.length > 0 ? (
            <DataTable
              rows={t.placements}
              rowKey={(r) => `${r.place}-${r.userId}`}
              empty="No placements"
              columns={[
                { header: "Place", align: "right", sort: (r) => r.place, cell: (r) => <span className={`font-mono ${r.place <= 3 ? "text-gold" : ""}`}>#{r.place}</span> },
                { header: "Player", sort: (r) => r.username, cell: (r) => <Link className="hover:text-gold" href={`/players/${r.userId}`}>{r.username}</Link> },
                { header: "Prize", align: "right", sort: (r) => r.prize, cell: (r) => <span className="font-mono text-gold">{chips(r.prize)}</span> },
              ]}
            />
          ) : (
            <DataTable
              rows={standings}
              rowKey={(r) => r.userId}
              empty="No registered players"
              columns={[
                { header: "Player", sort: (r) => r.username, cell: (r) => <Link className="hover:text-gold" href={`/players/${r.userId}`}>{r.username}</Link> },
                { header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
                { header: "Stack", align: "right", sort: (r) => r.stack ?? -1, cell: (r) => <span className="font-mono">{chips(r.stack)}</span> },
                { header: "Place", align: "right", sort: (r) => r.place ?? 1e9, cell: (r) => (r.place ? `#${r.place}` : "—") },
              ]}
            />
          )}
        </Card>
        <Card title="Blind levels">
          <div className="max-h-[480px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-panel">
                <tr className="text-muted">
                  <th className="py-1 text-left font-normal">Lvl</th>
                  <th className="py-1 text-right font-normal">Blinds</th>
                  <th className="py-1 text-right font-normal">Ante</th>
                  <th className="py-1 text-right font-normal">Min</th>
                </tr>
              </thead>
              <tbody>
                {t.blindLevels.map((l) => (
                  <tr key={l.level} className={l.level === t.currentLevel ? "bg-emerald-deep/60 text-gold" : l.isBreak ? "text-subtle" : ""}>
                    <td className="py-1">{l.isBreak ? "Break" : l.level}</td>
                    <td className="py-1 text-right font-mono">{l.isBreak ? "—" : `${chips(l.smallBlind)}/${chips(l.bigBlind)}`}</td>
                    <td className="py-1 text-right font-mono">{chips(l.ante)}</td>
                    <td className="py-1 text-right font-mono">{l.minutes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
