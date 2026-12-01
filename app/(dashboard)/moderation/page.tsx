import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { ChatViolationView, Page } from "@/lib/admin.contracts";
import type { AppealItem, ModerationCase, QueueItemView } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { buttonClass } from "@/components/ui/button";
import { dateTime, num, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt, SUSPEND_CATEGORIES } from "@/lib/options";
import { decideAppeal, liftSuspension, resolveCase } from "./actions";

export const metadata: Metadata = { title: "Moderation" };

const TABS = [
  { id: "queue", label: "Report queue" },
  { id: "case", label: "Case view" },
  { id: "appeals", label: "Appeals" },
  { id: "chat", label: "Chat violations" },
  { id: "audit", label: "Moderation log" },
];

export default async function ModerationPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "queue";
  const admin = await getAdmin();
  const act = can(admin, "moderation.act");
  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Moderation" description="Player reports, enforcement, appeals and the chat filter." />
      <Tabs tabs={TABS} active={tab} basePath="/moderation" preserve={tab === "case" ? { user: params.user } : undefined} />
      {tab === "queue" && <Queue />}
      {tab === "case" && <CaseView userId={params.user} act={act} />}
      {tab === "appeals" && <Appeals params={params} act={act} />}
      {tab === "chat" && <ChatViolations params={params} />}
      {tab === "audit" && <ModAudit />}
    </>
  );
}

async function Queue() {
  const res = await tryApi<{ items: QueueItemView[] }>(`${ADMIN_API}/moderation/queue`);
  if (!res.ok) return <ErrorState error={res.error} />;
  return (
    <Card subtitle="Grouped by reported player, highest priority first (recent distinct reporters, severity, repeat offences).">
      <DataTable
        caption="Report queue"
        rows={res.data.items}
        rowKey={(q) => q.targetUserId}
        rowHref={(q) => `/moderation?tab=case&user=${q.targetUserId}`}
        empty="Queue is clear — no open reports"
        columns={[
          { header: "Priority", align: "right", sort: (q) => q.priority, cell: (q) => <span className={`font-mono ${q.priority >= 40 ? "text-coral" : q.priority >= 20 ? "text-amber" : ""}`}>{q.priority}</span> },
          {
            header: "Player",
            sort: (q) => q.targetUsername,
            cell: (q) => (
              <div>
                <Link href={`/moderation?tab=case&user=${q.targetUserId}`} className="font-medium hover:text-gold">
                  {q.targetUsername}
                </Link>
                <p className="font-mono text-[11px] text-subtle">{q.targetPlayerId}</p>
              </div>
            ),
          },
          { header: "Open reports", align: "right", sort: (q) => q.openReports, cell: (q) => num(q.openReports) },
          { header: "Reporters", align: "right", sort: (q) => q.distinctReporters, cell: (q) => num(q.distinctReporters) },
          {
            header: "Reasons",
            cell: (q) => (
              <div className="flex flex-wrap gap-1">
                {Object.entries(q.reasons).map(([r, n]) => (
                  <Badge key={r} tone="amber">
                    {titleCase(r)} ×{n}
                  </Badge>
                ))}
              </div>
            ),
          },
          { header: "Prior", align: "right", sort: (q) => q.priorSuspensions, cell: (q) => num(q.priorSuspensions) },
          { header: "Suspended", cell: (q) => (q.currentlySuspended ? <Badge tone="coral">Suspended</Badge> : "—") },
          { header: "Last report", sort: (q) => q.lastReportAt, cell: (q) => <span className="text-xs">{dateTime(q.lastReportAt)}</span> },
        ]}
      />
    </Card>
  );
}

async function CaseView({ userId, act }: { userId?: string; act: boolean }) {
  if (!userId) {
    return (
      <Card>
        <FilterBar path="/moderation" keep={["tab"]} values={{ tab: "case" }} fields={[{ type: "search", name: "user", label: "User id", placeholder: "Open a case by user id" }]} />
        <EmptyState title="Pick a player from the queue or enter a user id" />
      </Card>
    );
  }
  const res = await tryApi<ModerationCase>(`${ADMIN_API}/moderation/users/${encodeURIComponent(userId)}`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const c = res.data;
  const open = c.reports.filter((r) => r.status === "OPEN");
  const activeSuspension = c.user.status === "SUSPENDED" || c.user.status === "BANNED";
  return (
    <div className="space-y-4">
      <Card
        title={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/players/${c.user.userId}`} className="hover:text-gold">
              {c.user.username}
            </Link>
            <span className="font-mono text-xs text-subtle">{c.user.playerId}</span>
            <StatusBadge status={c.user.status} />
            {c.user.isGuest && <Badge>Guest</Badge>}
          </span>
        }
        subtitle={`Joined ${dateTime(c.user.createdAt)} · ${open.length} open report(s) · ${c.suspensions.length} suspension(s) on record`}
        actions={
          act ? (
            <>
              {activeSuspension && <ActionDialog action={liftSuspension.bind(null, c.user.userId)} label="Lift suspension" title="Lift suspension" requireReason />}
              <ActionDialog
                action={resolveCase.bind(null, c.user.userId)}
                label="Resolve reports"
                title={`Resolve reports against ${c.user.username}`}
                description="Applies to all open reports. Reporters are notified when action is taken (without details)."
                variant="primary"
                submitLabel="Apply decision"
                fields={[
                  {
                    name: "action",
                    label: "Decision",
                    type: "select",
                    required: true,
                    defaultValue: "DISMISS",
                    options: [
                      { value: "DISMISS", label: "Dismiss — no violation" },
                      { value: "WARN", label: "Warn the player" },
                      { value: "SUSPEND", label: "Suspend (temporary)" },
                      { value: "BAN", label: "Ban (permanent)" },
                    ],
                  },
                  { name: "category", label: "Category", type: "select", required: true, options: SUSPEND_CATEGORIES, defaultValue: "OTHER" },
                  { name: "durationHours", label: "Suspension length (hours)", type: "number", min: 1, max: 2160, help: "SUSPEND only — 1 h to 90 days" },
                  { name: "playerReason", label: "Player-facing reason", type: "textarea", help: "Required for WARN / SUSPEND / BAN" },
                  { name: "note", label: "Internal note (audit log)", type: "textarea" },
                ]}
              />
            </>
          ) : undefined
        }
      >
        <DataTable
          dense
          rows={c.reports}
          rowKey={(r) => r.reportId}
          empty="No reports against this player"
          columns={[
            { header: "When", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{dateTime(r.createdAt)}</span> },
            { header: "Reason", sort: (r) => r.reason, cell: (r) => <Badge tone="amber">{titleCase(r.reason)}</Badge> },
            { header: "Details", cell: (r) => <span className="text-xs whitespace-pre-wrap text-muted">{r.details ?? "—"}</span> },
            {
              header: "Reporter",
              cell: (r) =>
                r.reporterId ? (
                  <Link href={`/players/${r.reporterId}`} className="font-mono text-xs hover:text-gold">
                    {String(r.reporterId).slice(0, 8)}…
                  </Link>
                ) : (
                  "—"
                ),
            },
            { header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Suspension history">
          <DataTable
            dense
            rows={c.suspensions}
            rowKey={(s) => s.suspensionId}
            empty="Clean record"
            columns={[
              { header: "Started", sort: (s) => s.startedAt, cell: (s) => <span className="text-xs">{dateTime(s.startedAt)}</span> },
              { header: "Category", cell: (s) => <Badge tone="coral">{titleCase(s.category)}</Badge> },
              { header: "Reason", cell: (s) => <span className="text-xs">{s.reason}</span> },
              { header: "Until", cell: (s) => <span className="text-xs">{s.permanent ? "Permanent" : dateTime(s.until)}</span> },
              { header: "Lifted", cell: (s) => (s.liftedAt ? <span className="text-xs text-teal">{dateTime(s.liftedAt)}</span> : "—") },
              { header: "Appeal", cell: (s) => (s.appeal ? <StatusBadge status={s.appeal.status} /> : "—") },
            ]}
          />
        </Card>
        <Card title="Case log">
          {c.audit.length ? (
            <ul className="space-y-2 text-sm">
              {c.audit.map((a) => (
                <li key={a.id} className="border-b border-line/60 pb-2">
                  <p>
                    <Badge tone="gold">{a.action}</Badge> <span className="text-xs text-muted">by {a.actor}</span>
                    <span className="ml-2 text-xs text-subtle">{dateTime(a.at)}</span>
                  </p>
                  {a.details && Object.keys(a.details).length > 0 && (
                    <pre className="mt-1 overflow-x-auto rounded bg-ink p-2 font-mono text-[11px] text-muted">{JSON.stringify(a.details, null, 2)}</pre>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No moderation actions yet" />
          )}
        </Card>
      </div>
    </div>
  );
}

async function Appeals({ params, act }: { params: Record<string, string>; act: boolean }) {
  const status = params.status ?? "PENDING";
  const res = await tryApi<{ appeals?: AppealItem[]; items?: AppealItem[] }>(`${ADMIN_API}/moderation/appeals`, { query: { status: status === "ALL" ? undefined : status } });
  const rows = res.ok ? (res.data.items ?? res.data.appeals ?? []) : [];
  return (
    <Card>
      <FilterBar
        path="/moderation"
        keep={["tab"]}
        values={{ ...params, tab: "appeals", status }}
        fields={[{ type: "select", name: "status", label: "Status", allLabel: "Pending", options: [...opt(["UPHELD", "OVERTURNED"]), { value: "ALL", label: "All" }] }]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          caption="Appeals"
          rows={rows}
          rowKey={(a) => a.appealId}
          empty="No appeals"
          columns={[
            { header: "Filed", sort: (a) => a.createdAt, cell: (a) => <span className="text-xs">{dateTime(a.createdAt)}</span> },
            { header: "Player", sort: (a) => a.username, cell: (a) => <Link href={`/moderation?tab=case&user=${a.userId}`} className="hover:text-gold">{a.username}</Link> },
            {
              header: "Suspension",
              cell: (a) =>
                a.suspension ? (
                  <div className="text-xs">
                    <Badge tone="coral">{titleCase(a.suspension.category)}</Badge>
                    <p className="mt-0.5 text-muted">{a.suspension.reason}</p>
                  </div>
                ) : (
                  "—"
                ),
            },
            { header: "Appeal", cell: (a) => <p className="max-w-md text-xs whitespace-pre-wrap">{a.message}</p> },
            {
              header: "Status",
              sort: (a) => a.status,
              cell: (a) => (
                <div>
                  <StatusBadge status={a.status} tone={a.status === "PENDING" ? "amber" : a.status === "OVERTURNED" ? "teal" : "neutral"} />
                  {a.response && <p className="mt-1 max-w-xs text-[11px] text-subtle">{a.response}</p>}
                </div>
              ),
            },
            {
              header: "",
              cell: (a) =>
                act && a.status === "PENDING" ? (
                  <ActionDialog
                    action={decideAppeal.bind(null, a.appealId)}
                    label="Decide"
                    title={`Decide appeal from ${a.username}`}
                    variant="primary"
                    submitLabel="Send decision"
                    fields={[
                      {
                        name: "decision",
                        label: "Decision",
                        type: "select",
                        required: true,
                        options: [
                          { value: "UPHOLD", label: "Uphold — keep the suspension" },
                          { value: "OVERTURN", label: "Overturn — lift it now" },
                        ],
                      },
                      { name: "response", label: "Response to the player", type: "textarea", required: true, minLength: 5 },
                    ]}
                  />
                ) : null,
            },
          ]}
        />
      )}
    </Card>
  );
}

async function ChatViolations({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<ChatViolationView>>(`${ADMIN_API}/moderation/chat-violations`, {
    query: { channel: params.channel, userId: params.userId, cursor: params.cursor, limit: 50 },
  });
  const p = { ...params, tab: "chat" };
  return (
    <Card subtitle="Messages masked by the chat filter (latest 1000). Originals are kept for review only.">
      <FilterBar
        path="/moderation"
        keep={["tab"]}
        values={p}
        fields={[
          { type: "select", name: "channel", label: "Channel", options: opt(["TABLE", "CLUB", "DM"]) },
          { type: "text", name: "userId", label: "User id" },
        ]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <DataTable
            caption="Chat violations"
            rows={res.data.items}
            rowKey={(v) => v.id}
            empty="No filtered messages"
            columns={[
              { header: "When", sort: (v) => v.at, cell: (v) => <span className="text-xs whitespace-nowrap">{dateTime(v.at)}</span> },
              { header: "Channel", sort: (v) => v.channel, cell: (v) => <Badge tone={v.channel === "DM" ? "violet" : v.channel === "CLUB" ? "gold" : "teal"}>{v.channel}</Badge> },
              { header: "Player", sort: (v) => v.username, cell: (v) => <Link href={`/moderation?tab=case&user=${v.userId}`} className="hover:text-gold">{v.username ?? v.userId}</Link> },
              { header: "Original", cell: (v) => <span className="text-sm text-coral">{v.original}</span> },
              { header: "Shown as", cell: (v) => <span className="text-xs text-muted">{v.masked}</span> },
              {
                header: "Context",
                cell: (v) =>
                  v.channel === "TABLE" ? (
                    <Link href={`/games/${v.contextId}`} className="font-mono text-[11px] hover:text-gold">{v.contextId}</Link>
                  ) : v.channel === "CLUB" ? (
                    <Link href={`/clubs/${v.contextId}`} className="font-mono text-[11px] hover:text-gold">{v.contextId}</Link>
                  ) : (
                    <span className="font-mono text-[11px]">{v.contextId}</span>
                  ),
              },
            ]}
          />
          <CursorPagination path="/moderation" params={p} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}

type ModAuditRow = { id: string; at: number; actor: string; action: string; targetUserId?: string | null; targetId?: string | null; reason?: string | null; details?: Record<string, unknown> };

async function ModAudit() {
  const res = await tryApi<{ entries?: ModAuditRow[]; items?: ModAuditRow[] }>(`${ADMIN_API}/moderation/audit`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const rows = res.data.items ?? res.data.entries ?? [];
  return (
    <Card
      subtitle="Moderation slice of the central audit log"
      actions={
        <Link href="/admins?tab=audit" className={buttonClass("ghost", "sm")}>
          Full audit log →
        </Link>
      }
    >
      <DataTable
        dense
        rows={rows}
        rowKey={(a) => a.id}
        empty="No moderation actions"
        columns={[
          { header: "When", sort: (a) => a.at, cell: (a) => <span className="text-xs">{dateTime(a.at)}</span> },
          { header: "Actor", sort: (a) => a.actor, cell: (a) => <span className="text-xs">{a.actor}</span> },
          { header: "Action", sort: (a) => a.action, cell: (a) => <Badge tone="gold">{a.action}</Badge> },
          {
            header: "Target",
            cell: (a) => {
              const t = a.targetUserId ?? a.targetId;
              return t ? <Link href={`/moderation?tab=case&user=${t}`} className="font-mono text-[11px] hover:text-gold">{t}</Link> : "—";
            },
          },
          { header: "Reason", cell: (a) => <span className="text-xs text-muted">{a.reason ?? (a.details?.reason as string | undefined) ?? "—"}</span> },
        ]}
      />
    </Card>
  );
}
