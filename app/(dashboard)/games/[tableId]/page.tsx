import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminTableDetail } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, KeyValue, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { PlayingCard } from "@/components/ui/playing-card";
import { chips, dateTime, num, pct, titleCase } from "@/lib/format";
import { closeTable, kickPlayer } from "../actions";

export default async function TableDetailPage({ params }: PageProps<"/games/[tableId]">) {
  const { tableId } = await params;
  const [admin, res] = await Promise.all([getAdmin(), tryApi<AdminTableDetail>(`${ADMIN_API}/tables/${encodeURIComponent(tableId)}`)]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Table" back={{ href: "/games", label: "Live tables" }} />
        <ErrorState error={res.error} />
      </>
    );
  }
  const t = res.data;
  const manage = can(admin, "tables.manage");

  return (
    <>
      <PageHeader
        back={{ href: "/games", label: "Live tables" }}
        eyebrow={<span className="font-mono">{t.tableId}</span>}
        title={t.name}
        description={
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="gold">{titleCase(t.kind)}</Badge>
            <span className="font-mono text-ivory">
              {chips(t.smallBlind)}/{chips(t.bigBlind)}
            </span>
            <StatusBadge status={t.handInProgress ? "LIVE" : t.status} />
            {t.closing && <Badge tone="coral">Closing after hand</Badge>}
            <span className="text-xs text-subtle">Last activity {dateTime(t.lastActivityAt)} · refresh the page for the latest state</span>
          </div>
        }
        actions={
          manage && !t.closing ? (
            <ActionDialog
              action={closeTable.bind(null, t.tableId)}
              label="Close table"
              title={`Close ${t.name}`}
              description="Everyone is cashed out to their wallet. “Now” voids the hand in progress and returns each player's starting stack."
              danger
              requireReason
              fields={[
                {
                  name: "mode",
                  label: "When",
                  type: "select",
                  required: true,
                  defaultValue: "AFTER_HAND",
                  options: [
                    { value: "AFTER_HAND", label: "After the current hand" },
                    { value: "NOW", label: "Now (void hand in progress)" },
                  ],
                },
              ]}
            />
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Pot" value={chips(t.pot)} tone="gold" />
        <StatCard label="Current bet" value={chips(t.currentBet)} />
        <StatCard label="Seated" value={`${t.seated}/${t.maxSeats}`} hint={`${t.humans} humans`} tone="teal" />
        <StatCard label="Spectators" value={num(t.spectators)} />
        <StatCard label="Hands / hour" value={num(Math.round(t.recent.handsPerHour))} hint={`${num(t.recent.hands)} recent hands`} />
        <StatCard label="Avg pot" value={chips(Math.round(t.recent.avgPot))} hint={`${pct(t.recent.playersPerFlopPct)} see the flop`} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Board" subtitle={t.handId ? `Hand #${t.handNumber} · ${t.handId}` : "No hand in progress"} className="xl:col-span-1">
          <div className="flex min-h-16 flex-wrap items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-royal/60 to-emerald-deep p-4 shadow-inner">
            {t.communityCards.length ? (
              t.communityCards.map((c, i) => <PlayingCard key={`${c}-${i}`} card={c} />)
            ) : (
              <span className="text-sm text-muted">No community cards</span>
            )}
          </div>
          <div className="mt-4">
            <KeyValue
              items={[
                ["Street", titleCase(t.status)],
                ["Dealer seat", t.dealerSeat ?? "—"],
                ["Turn seat", t.currentTurnSeat ?? "—"],
                ["Buy-in", `${chips(t.minBuyIn)} – ${chips(t.maxBuyIn)}`],
                ["Owner", t.ownerId ? <Link key="o" href={`/players/${t.ownerId}`} className="text-gold hover:underline">{t.ownerId}</Link> : "—"],
                ["Template", t.templateId ?? "—"],
              ]}
            />
          </div>
        </Card>
        <Card title="Seats" subtitle="Stacks and commitments (public information only)" className="xl:col-span-2">
          <DataTable
            rows={t.seats}
            rowKey={(s) => `${s.seat}-${s.userId}`}
            empty="Nobody seated"
            columns={[
              {
                header: "Seat",
                sort: (s) => s.seat,
                cell: (s) => (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    {s.seat}
                    {s.seat === t.dealerSeat && <Badge tone="gold" title="Dealer">D</Badge>}
                    {s.seat === t.currentTurnSeat && <Badge tone="teal" title="To act">▶</Badge>}
                  </span>
                ),
              },
              {
                header: "Player",
                sort: (s) => s.username,
                cell: (s) =>
                  s.isBot ? (
                    <span className="text-muted">
                      {s.username} <Badge>Bot</Badge>
                    </span>
                  ) : (
                    <Link href={`/players/${s.userId}`} className="text-ivory hover:text-gold">
                      {s.username}
                    </Link>
                  ),
              },
              { header: "Stack", align: "right", sort: (s) => s.stack, cell: (s) => <span className="font-mono">{chips(s.stack)}</span> },
              { header: "Bet", align: "right", sort: (s) => s.betThisRound, cell: (s) => <span className="font-mono">{chips(s.betThisRound)}</span> },
              { header: "In pot", align: "right", sort: (s) => s.totalCommitted, cell: (s) => <span className="font-mono">{chips(s.totalCommitted)}</span> },
              { header: "Status", cell: (s) => <Badge tone={s.status === "FOLDED" ? "neutral" : s.status === "ALL_IN" ? "gold" : "teal"}>{titleCase(s.status)}</Badge> },
              {
                header: "Conn.",
                cell: (s) => (
                  <span className={s.connected ? "text-teal" : "text-coral"} aria-label={s.connected ? "Connected" : "Disconnected"}>
                    ●
                  </span>
                ),
              },
              {
                header: "",
                cell: (s) =>
                  manage && !s.isBot ? (
                    <ActionDialog
                      action={kickPlayer.bind(null, t.tableId)}
                      label="Kick"
                      title={`Remove ${s.username} from the table`}
                      description="Folds them if needed; their chips go back to the wallet (now or after the hand)."
                      danger
                      size="sm"
                      requireReason
                      hidden={{ userId: s.userId }}
                    />
                  ) : null,
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
