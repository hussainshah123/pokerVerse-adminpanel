import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { AdminBugItem, AdminTicketItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { dateTime, num, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";

export const metadata: Metadata = { title: "Support" };

const TABS = [
  { id: "tickets", label: "Tickets" },
  { id: "bugs", label: "Bug reports" },
];

export default async function SupportPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "tickets";
  return (
    <>
      <PageHeader eyebrow="Trust & Safety" title="Support" description="Player tickets and in-app bug reports." />
      <Tabs tabs={TABS} active={tab} basePath="/support" />
      {tab === "tickets" ? <Tickets params={params} /> : <Bugs params={params} />}
    </>
  );
}

async function Tickets({ params }: { params: Record<string, string> }) {
  const status = params.status ?? "OPEN";
  const res = await tryApi<Page<AdminTicketItem>>(`${ADMIN_API}/support/tickets`, {
    query: { status: status === "ALL" ? undefined : status, category: params.category, assignee: params.assignee, q: params.q, cursor: params.cursor, limit: 50 },
  });
  const p = { ...params, tab: "tickets", status };
  return (
    <Card>
      <FilterBar
        path="/support"
        keep={["tab"]}
        values={p}
        fields={[
          { type: "search", name: "q", label: "Search", placeholder: "subject, username" },
          { type: "select", name: "status", label: "Status", allLabel: "Open", options: [...opt(["ANSWERED", "CLOSED"]), { value: "ALL", label: "All" }] },
          { type: "select", name: "category", label: "Category", options: opt(["ACCOUNT", "PURCHASES", "GAMEPLAY", "ABUSE", "TECHNICAL", "OTHER"]) },
          { type: "text", name: "assignee", label: "Assignee", placeholder: "admin id, 'me' or 'none'" },
        ]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <DataTable
            caption="Support tickets"
            rows={res.data.items}
            rowKey={(t) => t.ticketId}
            rowHref={(t) => `/support/${t.ticketId}`}
            empty="No tickets"
            columns={[
              {
                header: "Subject",
                sort: (t) => t.subject,
                cell: (t) => (
                  <div>
                    <Link href={`/support/${t.ticketId}`} className="font-medium hover:text-gold">
                      {t.subject}
                    </Link>
                    <p className="text-xs text-subtle">
                      {t.username ?? t.userId} · {num(t.messages)} messages
                    </p>
                  </div>
                ),
              },
              { header: "Category", sort: (t) => t.category, cell: (t) => <Badge>{titleCase(t.category)}</Badge> },
              { header: "Status", sort: (t) => t.status, cell: (t) => <StatusBadge status={t.status} tone={t.status === "OPEN" ? "amber" : t.status === "ANSWERED" ? "teal" : "neutral"} /> },
              {
                header: "Waiting on",
                sort: (t) => t.lastMessageFrom,
                cell: (t) => (t.status === "CLOSED" ? "—" : t.lastMessageFrom === "PLAYER" ? <Badge tone="coral">Support</Badge> : <Badge>Player</Badge>),
              },
              { header: "Assignee", sort: (t) => t.assignedTo?.email, cell: (t) => <span className="text-xs">{t.assignedTo?.email ?? "Unassigned"}</span> },
              { header: "Updated", sort: (t) => t.updatedAt, cell: (t) => <span className="text-xs">{dateTime(t.updatedAt)}</span> },
            ]}
          />
          <CursorPagination path="/support" params={p} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}

async function Bugs({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminBugItem>>(`${ADMIN_API}/support/bugs`, { query: { cursor: params.cursor, limit: 50 } });
  if (!res.ok) return <ErrorState error={res.error} />;
  return (
    <Card>
      <DataTable
        caption="Bug reports"
        rows={res.data.items}
        rowKey={(b) => b.bugId}
        empty="No bug reports"
        columns={[
          { header: "When", sort: (b) => b.createdAt, cell: (b) => <span className="text-xs whitespace-nowrap">{dateTime(b.createdAt)}</span> },
          { header: "Player", sort: (b) => b.username, cell: (b) => <Link href={`/players/${b.userId}`} className="hover:text-gold">{b.username ?? b.userId}</Link> },
          { header: "App", sort: (b) => b.appVersion, cell: (b) => <span className="font-mono text-xs">{b.appVersion}</span> },
          { header: "Device", sort: (b) => b.device, cell: (b) => <span className="text-xs">{b.device}</span> },
          {
            header: "Description",
            cell: (b) => (
              <div className="max-w-xl">
                <p className="text-sm whitespace-pre-wrap">{b.description}</p>
                {b.hasLogs && b.logs && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-gold">Logs</summary>
                    <pre className="mt-1 max-h-60 overflow-auto rounded bg-ink p-2 font-mono text-[11px] text-muted">{b.logs}</pre>
                  </details>
                )}
              </div>
            ),
          },
        ]}
      />
      <CursorPagination path="/support" params={{ ...params, tab: "bugs" }} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
    </Card>
  );
}
