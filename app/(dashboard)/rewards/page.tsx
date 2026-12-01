import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminLiveEvent, DailyLadderView, MissionsPoolView, MissionTemplateView } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog, ActionForm } from "@/components/ui/action-dialog";
import { BarChart } from "@/components/charts/charts";
import { chips, dateTime, num } from "@/lib/format";
import { str, type SearchParams } from "@/lib/params";
import { createEvent, endEvent, grantReward, resetLadder, updateLadder } from "./actions";

export const metadata: Metadata = { title: "Rewards & events" };

const TABS = [
  { id: "daily", label: "Daily ladder" },
  { id: "missions", label: "Missions" },
  { id: "events", label: "Live events" },
  { id: "grant", label: "Grant reward" },
];

export default async function RewardsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "daily";
  const admin = await getAdmin();
  const manage = can(admin, "rewards.manage");
  return (
    <>
      <PageHeader eyebrow="Engagement" title="Rewards & events" description="Daily login ladder, mission pool, live-ops events and goodwill grants." />
      <Tabs tabs={TABS.filter((t) => t.id !== "grant" || can(admin, "rewards.grant"))} active={tab} basePath="/rewards" />
      {tab === "daily" && <Daily manage={manage} />}
      {tab === "missions" && <Missions />}
      {tab === "events" && <Events manage={manage} />}
      {tab === "grant" && <Grant />}
    </>
  );
}

async function Daily({ manage }: { manage: boolean }) {
  const res = await tryApi<DailyLadderView>(`${ADMIN_API}/rewards/daily`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const d = res.data;
  const total = d.ladder.reduce((a, b) => a + b, 0);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <div className="space-y-4 xl:col-span-3">
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Streak length" value={`${d.ladder.length} days`} />
          <StatCard label="Chips per full streak" value={chips(total)} tone="gold" />
          <StatCard label="Last change" value={<span className="text-sm">{dateTime(d.updatedAt)}</span>} hint={d.updatedBy ?? "defaults"} />
        </div>
        <Card title="Current ladder" subtitle="Chips paid on streak day N (gold) vs. defaults (teal)">
          <BarChart
            label="Daily reward ladder"
            stacked={false}
            labels={Array.from({ length: Math.max(d.ladder.length, d.defaultLadder.length) }, (_, i) => `Day ${i + 1}`)}
            series={[
              { name: "Current", values: d.ladder, color: "#d7b46a" },
              { name: "Default", values: d.defaultLadder, color: "#39d5c2" },
            ]}
          />
        </Card>
      </div>
      <Card
        title="Edit ladder"
        subtitle="3–14 consecutive days, 1 – 1,000,000 chips each. Leave trailing days blank to shorten the streak."
        className="xl:col-span-2"
        actions={
          manage ? (
            <ActionDialog
              action={resetLadder.bind(null, d.defaultLadder)}
              label="Reset to defaults"
              title="Reset ladder to defaults"
              description={`Defaults: ${d.defaultLadder.map((v) => chips(v)).join(" · ")}`}
              variant="ghost"
              requireReason
            />
          ) : undefined
        }
      >
        {manage ? (
          <ActionForm
            action={updateLadder}
            requireReason
            submitLabel="Save ladder"
            fields={Array.from({ length: 14 }, (_, i) => ({
              name: `day${i + 1}`,
              label: `Day ${i + 1}`,
              type: "number" as const,
              min: 1,
              max: 1_000_000,
              required: i < 3,
              defaultValue: d.ladder[i],
            }))}
          />
        ) : (
          <p className="text-sm text-muted">Read-only: your role lacks rewards.manage.</p>
        )}
      </Card>
    </div>
  );
}

function MissionTable({ rows }: { rows: MissionTemplateView[] }) {
  return (
    <DataTable
      dense
      rows={rows}
      rowKey={(m) => m.id}
      empty="No missions"
      columns={[
        {
          header: "Mission",
          sort: (m) => m.title,
          cell: (m) => (
            <div>
              <p className="font-medium">{m.title}</p>
              <p className="text-xs text-subtle">{m.description}</p>
            </div>
          ),
        },
        { header: "Target", align: "right", sort: (m) => m.target, cell: (m) => num(m.target) },
        { header: "Chips", align: "right", sort: (m) => m.chips, cell: (m) => <span className="font-mono text-gold">{chips(m.chips)}</span> },
        { header: "XP", align: "right", sort: (m) => m.xp, cell: (m) => num(m.xp) },
        { header: "Cosmetics", cell: (m) => (m.cosmetics.length ? m.cosmetics.map((c) => <Badge key={c} tone="violet">{c}</Badge>) : "—") },
      ]}
    />
  );
}

async function Missions() {
  const res = await tryApi<MissionsPoolView>(`${ADMIN_API}/rewards/missions`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const m = res.data;
  return (
    <>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <StatCard label="Daily per player" value={num(m.dailyPerPlayer)} />
        <StatCard label="Weekly per player" value={num(m.weeklyPerPlayer)} />
        <StatCard label="Event chip multiplier" value={`×${m.chipMultiplier}`} tone={m.chipMultiplier > 1 ? "gold" : "default"} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Daily pool" subtitle={`${m.daily.length} templates`}>
          <MissionTable rows={m.daily} />
        </Card>
        <Card title="Weekly pool" subtitle={`${m.weekly.length} templates`}>
          <MissionTable rows={m.weekly} />
        </Card>
      </div>
    </>
  );
}

async function Events({ manage }: { manage: boolean }) {
  const res = await tryApi<{ items: AdminLiveEvent[] }>(`${ADMIN_API}/events`);
  return (
    <Card
      title="Live-ops events"
      subtitle="Multipliers apply to XP and mission chips while active. Built-in events can be ended early but not edited."
      actions={
        manage ? (
          <ActionDialog
            action={createEvent}
            label="New event"
            title="Create live event"
            variant="primary"
            submitLabel="Create event"
            fields={[
              { name: "title", label: "Title", required: true, wide: true },
              { name: "description", label: "Description (shown to players)", type: "textarea", required: true },
              { name: "startsAt", label: "Starts (UTC)", type: "datetime-local", required: true },
              { name: "endsAt", label: "Ends (UTC)", type: "datetime-local", required: true, help: "Max 60 days long" },
              { name: "xpMultiplier", label: "XP multiplier", type: "number", min: 1, max: 5, step: 0.1, placeholder: "e.g. 2" },
              { name: "missionChipMultiplier", label: "Mission chip multiplier", type: "number", min: 1, max: 5, step: 0.1 },
              { name: "royalFlushBonusChips", label: "Royal flush bonus (chips)", type: "number", min: 0, max: 1_000_000 },
              { name: "reason", label: "Change note (audit log)", type: "text" },
            ]}
          />
        ) : undefined
      }
    >
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          rows={res.data.items}
          rowKey={(e) => e.id}
          empty="No events"
          columns={[
            {
              header: "Event",
              sort: (e) => e.title,
              cell: (e) => (
                <div>
                  <p className="font-medium">{e.title}</p>
                  <p className="line-clamp-1 text-xs text-subtle">{e.description}</p>
                </div>
              ),
            },
            { header: "State", sort: (e) => e.state, cell: (e) => <StatusBadge status={e.state} tone={e.state === "ACTIVE" ? "teal" : e.state === "UPCOMING" ? "gold" : "neutral"} /> },
            { header: "Source", cell: (e) => <Badge tone={e.source === "ADMIN" ? "gold" : "neutral"}>{e.source === "ADMIN" ? "Console" : "Built-in"}</Badge> },
            { header: "Starts", sort: (e) => e.startsAt, cell: (e) => <span className="text-xs">{dateTime(e.startsAt)}</span> },
            { header: "Ends", sort: (e) => e.endsAt, cell: (e) => <span className="text-xs">{dateTime(e.endsAt)}</span> },
            {
              header: "Effects",
              cell: (e) => (
                <div className="flex flex-wrap gap-1">
                  {e.effects.xpMultiplier && <Badge tone="violet">XP ×{e.effects.xpMultiplier}</Badge>}
                  {e.effects.missionChipMultiplier && <Badge tone="gold">Missions ×{e.effects.missionChipMultiplier}</Badge>}
                  {e.effects.royalFlushBonusChips ? <Badge tone="teal">Royal +{chips(e.effects.royalFlushBonusChips)}</Badge> : null}
                </div>
              ),
            },
            {
              header: "",
              cell: (e) =>
                manage && e.state !== "ENDED" ? (
                  <ActionDialog action={endEvent.bind(null, e.id)} label="End now" title={`End “${e.title}”`} danger variant="ghost" requireReason />
                ) : null,
            },
          ]}
        />
      )}
    </Card>
  );
}

function Grant() {
  const idempotencyKey = `grant:${crypto.randomUUID()}`;
  return (
    <Card title="Grant chips" subtitle="Goodwill / compensation grant, recorded as ADMIN_ADJUSTMENT (reference admin-grant:…). Idempotent per form." className="max-w-2xl">
      <ActionForm
        action={grantReward}
        requireReason
        submitLabel="Grant chips"
        hidden={{ idempotencyKey }}
        fields={[
          { name: "userId", label: "User id", required: true, wide: true },
          { name: "amount", label: "Chips", type: "number", required: true, min: 1, max: 1_000_000 },
        ]}
      />
    </Card>
  );
}
