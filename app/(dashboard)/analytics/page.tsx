import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { EngagementResponse, FunnelResponse, PlatformSplitResponse, RetentionResponse, RevenueResponse, SignupPlatform } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { PLATFORM_META, PlatformBadge } from "@/components/ui/badge";
import { BarChart, CohortHeatmap, Donut, HBars, LineChart, PALETTE } from "@/components/charts/charts";
import { MatrixTable, MethodDonut, PlatformDonut, PlatformMethodBars } from "@/components/signup-charts";
import { compact, num, pct } from "@/lib/format";
import { int, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Analytics" };

const RANGES = [7, 14, 30, 60, 90];

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const days = RANGES.includes(int(sp, "days") ?? 0) ? int(sp, "days")! : 14;
  const [retention, engagement, revenue, funnel, platforms] = await Promise.all([
    tryApi<RetentionResponse>(`${ADMIN_API}/analytics/retention`, { query: { days: Math.max(days, 30) } }),
    tryApi<EngagementResponse>(`${ADMIN_API}/analytics/engagement`, { query: { days } }),
    tryApi<RevenueResponse>(`${ADMIN_API}/analytics/revenue`, { query: { days } }),
    tryApi<FunnelResponse>(`${ADMIN_API}/analytics/funnel`),
    tryApi<PlatformSplitResponse>(`${ADMIN_API}/analytics/platforms`),
  ]);

  return (
    <>
      <PageHeader eyebrow="Insights" title="Analytics" description="Retention, engagement, monetization and platform mix. Aggregates only — no player PII." />
      <Tabs tabs={RANGES.map((d) => ({ id: String(d), label: `${d} days` }))} active={String(days)} basePath="/analytics" param="days" />

      {/* -------- platform split -------- */}
      <section aria-labelledby="plat" className="mb-6">
        <h2 id="plat" className="mb-2 font-display text-lg">Platform & sign-up method</h2>
        {!platforms.ok ? (
          <ErrorState error={platforms.error} />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
            <Card title="Signups by platform" subtitle="All time">
              <PlatformDonut matrix={platforms.data.signups} label="Signups by platform, all time" />
            </Card>
            <Card title="Signups by method" subtitle="All time">
              <MethodDonut matrix={platforms.data.signups} label="Signups by method, all time" />
            </Card>
            <Card title="Active players by platform" subtitle="Last-login platform, active in 30 days">
              <Donut
                label="Active players by platform"
                centerLabel="active 30d"
                data={(Object.keys(platforms.data.active30d) as SignupPlatform[])
                  .filter((p) => p !== "UNKNOWN" || platforms.data.active30d[p] > 0)
                  .map((p) => ({ name: PLATFORM_META[p]?.label ?? p, value: platforms.data.active30d[p], color: PLATFORM_META[p]?.color }))}
              />
            </Card>
            <Card title="Platform × method">
              <PlatformMethodBars matrix={platforms.data.signups} label="Signups by platform and method" />
            </Card>
            <Card title="Signup matrix" className="lg:col-span-2">
              <MatrixTable matrix={platforms.data.signups} />
            </Card>
            <Card title="App versions in the wild" subtitle="Last-login version, active in 30 days" className="lg:col-span-2">
              <DataTable
                dense
                rows={[...platforms.data.appVersions].sort((a, b) => b.players - a.players)}
                rowKey={(v) => `${v.platform}-${v.version}`}
                empty="No version data yet"
                columns={[
                  { header: "Platform", sort: (v) => v.platform, cell: (v) => <PlatformBadge platform={v.platform} /> },
                  { header: "Version", sort: (v) => v.version, cell: (v) => <span className="font-mono">{v.version}</span> },
                  { header: "Players", align: "right", sort: (v) => v.players, cell: (v) => num(v.players) },
                ]}
              />
            </Card>
          </div>
        )}
      </section>

      {/* -------- retention -------- */}
      <section aria-labelledby="ret" className="mb-6">
        <h2 id="ret" className="mb-2 font-display text-lg">Retention</h2>
        {!retention.ok ? (
          <ErrorState error={retention.error} />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
            <div className="grid grid-cols-3 gap-3 xl:col-span-4">
              <StatCard label="D1 retention" value={pct(retention.data.average.d1)} tone="teal" hint="size-weighted average" />
              <StatCard label="D7 retention" value={pct(retention.data.average.d7)} tone="gold" />
              <StatCard label="D30 retention" value={pct(retention.data.average.d30)} />
            </div>
            <Card title="Cohort heatmap" subtitle="Share of each signup-day cohort active N days later" className="xl:col-span-4">
              <CohortHeatmap
                label="Retention cohorts"
                columns={["D1", "D7", "D30"]}
                rows={[...retention.data.cohorts].reverse().map((c) => ({ cohort: c.date, size: c.size, values: [c.d1, c.d7, c.d30] }))}
              />
            </Card>
          </div>
        )}
      </section>

      {/* -------- engagement -------- */}
      <section aria-labelledby="eng" className="mb-6">
        <h2 id="eng" className="mb-2 font-display text-lg">Engagement</h2>
        {!engagement.ok ? (
          <ErrorState error={engagement.error} />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="grid grid-cols-3 gap-3 xl:col-span-3">
              <StatCard label={`Hands (${days}d)`} value={compact(engagement.data.totals.hands)} tone="gold" />
              <StatCard label={`Sessions (${days}d)`} value={compact(engagement.data.totals.sessions)} />
              <StatCard label="Hands / player / day" value={engagement.data.totals.avgHandsPerPlayerPerDay.toFixed(1)} tone="teal" />
            </div>
            <Card title="DAU & sessions" className="xl:col-span-2">
              <LineChart
                label="Daily active users and sessions"
                labels={engagement.data.days.map((d) => d.date)}
                series={[
                  { name: "DAU", values: engagement.data.days.map((d) => d.dau), color: "#39d5c2" },
                  { name: "Sessions", values: engagement.data.days.map((d) => d.sessions), color: "#8fb1f5" },
                ]}
              />
            </Card>
            <Card title="Hands per day">
              <BarChart label="Hands dealt per day" dayLabels labels={engagement.data.days.map((d) => d.date)} series={[{ name: "Hands", values: engagement.data.days.map((d) => d.hands), color: "#d7b46a" }]} height={260} />
            </Card>
          </div>
        )}
      </section>

      {/* -------- revenue -------- */}
      <section aria-labelledby="rev" className="mb-6">
        <h2 id="rev" className="mb-2 font-display text-lg">Monetization & chip economy</h2>
        {!revenue.ok ? (
          <ErrorState error={revenue.error} />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:col-span-3">
              <StatCard label="Purchases" value={num(revenue.data.totals.purchases)} tone="gold" />
              <StatCard label="Chips purchased" value={compact(revenue.data.totals.purchasedChips)} />
              <StatCard label="Refunds" value={num(revenue.data.totals.refunds)} tone={revenue.data.totals.refunds ? "coral" : "default"} />
              <StatCard label="Chips granted (rewards)" value={compact(revenue.data.totals.chipsGranted)} tone="teal" />
            </div>
            <Card title="Purchased vs granted chips" subtitle="Sources of new chips per day" className="xl:col-span-2">
              <BarChart
                label="Purchased versus granted chips per day"
                dayLabels
                stacked={false}
                labels={revenue.data.days.map((d) => d.date)}
                series={[
                  { name: "Purchased", values: revenue.data.days.map((d) => d.purchasedChips), color: "#d7b46a" },
                  { name: "Granted", values: revenue.data.days.map((d) => d.chipsGranted), color: "#39d5c2" },
                ]}
              />
            </Card>
            <Card title="Purchases by product">
              <HBars
                label="Purchases by product"
                data={Object.entries(revenue.data.totals.byProduct)
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, value], i) => ({ name, value, color: PALETTE[i % PALETTE.length] }))}
              />
            </Card>
            <Card title="Purchases & refunds per day" className="xl:col-span-3">
              <LineChart
                label="Purchases and refunds per day"
                area={false}
                labels={revenue.data.days.map((d) => d.date)}
                series={[
                  { name: "Purchases", values: revenue.data.days.map((d) => d.purchases), color: "#d7b46a" },
                  { name: "Refunds", values: revenue.data.days.map((d) => d.refunds), color: "#d76b66" },
                ]}
              />
            </Card>
          </div>
        )}
      </section>

      {/* -------- funnel -------- */}
      <section aria-labelledby="fun">
        <h2 id="fun" className="mb-2 font-display text-lg">Conversion funnel</h2>
        {!funnel.ok ? (
          <ErrorState error={funnel.error} />
        ) : (
          <Card subtitle="Signup → first hand → first purchase (all time)">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <HBars
                  label="Conversion funnel"
                  showPctOfFirst
                  data={[
                    { name: "Signed up", value: funnel.data.signups, color: "#8fb1f5" },
                    { name: "Played first hand", value: funnel.data.playedFirstHand, color: "#39d5c2" },
                    { name: "Made first purchase", value: funnel.data.madeFirstPurchase, color: "#d7b46a" },
                  ]}
                />
              </div>
              <div className="grid grid-cols-1 gap-3">
                <StatCard label="Signup → hand" value={pct(funnel.data.signupToHand)} tone="teal" />
                <StatCard label="Hand → purchase" value={pct(funnel.data.handToPurchase)} tone="gold" />
                <StatCard label="Signup → purchase" value={pct(funnel.data.signupToPurchase)} />
              </div>
            </div>
          </Card>
        )}
      </section>
    </>
  );
}
