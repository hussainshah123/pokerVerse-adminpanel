import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { DashboardResponse } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { BarChart, HBars, LineChart } from "@/components/charts/charts";
import { MatrixTable, MethodDonut, PlatformDonut, PlatformMethodBars } from "@/components/signup-charts";
import { compact, dateTime, num } from "@/lib/format";
import { countryName, flag } from "@/lib/countries";
import { str, type SearchParams } from "@/lib/params";

const RANGES = [
  { id: "today", label: "Today" },
  { id: "last7d", label: "Last 7 days" },
  { id: "last30d", label: "Last 30 days" },
] as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const range = (RANGES.find((r) => r.id === str(sp, "range"))?.id ?? "last30d") as (typeof RANGES)[number]["id"];
  const res = await tryApi<DashboardResponse>(`${ADMIN_API}/dashboard`);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <ErrorState error={res.error} />
      </>
    );
  }
  const d = res.data;
  const matrix = d.signups[range];
  const rangeLabel = RANGES.find((r) => r.id === range)!.label.toLowerCase();

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Operations dashboard"
        description={<>Snapshot generated {dateTime(d.generatedAt)}</>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Players" value={compact(d.players.total)} hint={`${num(d.players.guests)} guests`} />
        <StatCard label="New today" value={num(d.players.newToday)} hint={`${num(d.players.new7d)} in 7d · ${num(d.players.new30d)} in 30d`} tone="gold" />
        <StatCard label="Online now" value={num(d.activity.onlineNow)} hint={`DAU ${num(d.activity.dau)} · WAU ${num(d.activity.wau)}`} tone="teal" />
        <StatCard label="MAU" value={compact(d.activity.mau)} hint={`DAU/MAU ${d.activity.mau ? ((d.activity.dau / d.activity.mau) * 100).toFixed(0) : 0}%`} />
        <StatCard label="Live tables" value={`${num(d.tables.active)} / ${num(d.tables.open)}`} hint={`${num(d.tables.seatedPlayers)} seated · ${num(d.tables.spectators)} watching`} tone="teal" />
        <StatCard label="Hands / min" value={d.tables.handsPerMinute.toFixed(1)} hint={`${num(d.tables.handsLastHour)} last hour`} />
        <StatCard label="Purchases today" value={num(d.purchases.countToday)} hint={`${compact(d.purchases.chipsToday)} chips · ${num(d.purchases.count7d)} in 7d`} tone="gold" />
        <StatCard label="VIP active" value={num(d.vip.active)} tone="gold" />
        <StatCard label="Chips in circulation" value={compact(d.economy.chipsInCirculation)} hint={`${compact(d.economy.chipsInWallets)} wallets · ${compact(d.economy.chipsOnTables)} tables`} />
        <StatCard
          label="Chip debt"
          value={compact(d.economy.chipDebt)}
          hint={`${num(d.purchases.refunds7d)} refunds in 7d`}
          tone={d.economy.chipDebt > 0 ? "coral" : "default"}
        />
        <StatCard
          label="Ledger mismatches"
          value={num(d.economy.reconciliationMismatches)}
          hint={<Link href="/wallet?tab=reconciliation" className="hover:text-gold">Open reconciliation →</Link>}
          tone={d.economy.reconciliationMismatches > 0 ? "coral" : "teal"}
        />
        <StatCard
          label="Suspended / banned"
          value={`${num(d.players.suspended)} / ${num(d.players.banned)}`}
          tone={d.players.banned + d.players.suspended > 0 ? "coral" : "default"}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <QueueLink href="/moderation" label="Open reports" value={d.queues.openReports} />
        <QueueLink href="/support" label="Open tickets" value={d.queues.openTickets} />
        <QueueLink href="/moderation?tab=appeals" label="Pending appeals" value={d.queues.pendingAppeals} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Signups" subtitle="Last 14 days (UTC)" className="xl:col-span-2">
          <LineChart label="Signups per day" labels={d.series.signups.map((p) => p.date)} series={[{ name: "Signups", values: d.series.signups.map((p) => p.value), color: "#d7b46a" }]} />
        </Card>
        <Card title="Daily active players" subtitle="Last 14 days">
          <LineChart label="DAU per day" labels={d.series.dau.map((p) => p.date)} series={[{ name: "DAU", values: d.series.dau.map((p) => p.value), color: "#39d5c2" }]} height={260} />
        </Card>
      </div>

      <section className="mt-5" aria-labelledby="acq-title">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="acq-title" className="font-display text-lg text-ivory">Acquisition — where players come from</h2>
            <p className="text-xs text-muted">Sign-up platform (Android / iOS) and sign-up method (Google / Apple / Email / Guest), {rangeLabel}</p>
          </div>
        </div>
        <Tabs tabs={RANGES.map((r) => ({ id: r.id, label: r.label }))} active={range} basePath="/" param="range" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          <Card title="By platform">
            <PlatformDonut matrix={matrix} label={`Signups by platform, ${rangeLabel}`} />
          </Card>
          <Card title="By sign-up method">
            <MethodDonut matrix={matrix} label={`Signups by method, ${rangeLabel}`} />
          </Card>
          <Card title="Platform × method" className="lg:col-span-2 xl:col-span-1">
            <PlatformMethodBars matrix={matrix} label={`Signups by platform and method, ${rangeLabel}`} />
          </Card>
          <Card title="Signup matrix" subtitle={`Counts, ${rangeLabel}`} className="lg:col-span-2 xl:col-span-3">
            <MatrixTable matrix={matrix} />
          </Card>
        </div>
      </section>

      <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {(
          [
            ["Players by country", "Where each account last played from", d.countries.players],
            ["Online now by country", "Seated or connected right now", d.countries.online],
            ["New players by country", "Signups, last 30 days", d.countries.signups30d],
          ] as const
        ).map(([title, subtitle, map]) => (
          <Card key={title} title={title} subtitle={subtitle}>
            <HBars
              label={title}
              data={Object.entries(map)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([code, value]) => ({ name: `${flag(code)} ${countryName(code)}`, value }))}
            />
          </Card>
        ))}
      </section>

      <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Purchases" subtitle="Completed store purchases per day, last 14 days" className="xl:col-span-2">
          <BarChart
            label="Purchases per day"
            dayLabels
            labels={d.series.purchases.map((p) => p.date)}
            series={[{ name: "Purchases", values: d.series.purchases.map((p) => p.value), color: "#d7b46a" }]}
          />
        </Card>
        <Card title="Top products" subtitle="Last 7 days">
          <HBars
            label="Purchases by product, last 7 days"
            data={Object.entries(d.purchases.byProduct7d)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([name, value]) => ({ name, value }))}
          />
        </Card>
      </div>
    </>
  );
}

function QueueLink({ href, label, value }: { href: string; label: string; value: number }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3 transition-colors hover:border-gold/40"
    >
      <span className="text-sm text-muted">{label}</span>
      <span className={`font-mono text-lg font-semibold ${value > 0 ? "text-amber" : "text-ivory"}`}>{num(value)}</span>
    </Link>
  );
}
