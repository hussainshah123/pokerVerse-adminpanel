import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminLedgerEntry, AdminPlayerListItem, ChipDebtItem, Page, ReconciliationReport } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { PlatformBadge, SignupMethodBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { chips, dateTime, signedChips } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { LEDGER_GROUPS, LEDGER_TYPES, dayToMs } from "./ledger";
import { LedgerTable } from "./ledger-table";

export const metadata: Metadata = { title: "Wallet & ledger" };

const TABS = [
  { id: "lookup", label: "Lookup" },
  { id: "ledger", label: "Global ledger" },
  { id: "reconciliation", label: "Reconciliation" },
  { id: "debt", label: "Chip debt" },
];

export default async function WalletPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "lookup";
  const admin = await getAdmin();

  return (
    <>
      <PageHeader
        eyebrow="Economy"
        title="Wallet & ledger"
        description="Virtual chips only. Every movement is an immutable ledger row; corrections are compensating adjustments, never balance edits."
      />
      <Tabs tabs={TABS} active={tab} basePath="/wallet" />
      {tab === "lookup" && <Lookup params={params} canSearch={can(admin, "players.read")} />}
      {tab === "ledger" && <Ledger params={params} />}
      {tab === "reconciliation" && <Reconciliation />}
      {tab === "debt" && <Debts />}
    </>
  );
}

async function Lookup({ params, canSearch }: { params: Record<string, string>; canSearch: boolean }) {
  const q = params.q;
  const res = q && canSearch ? await tryApi<Page<AdminPlayerListItem>>(`${ADMIN_API}/players`, { query: { q, limit: 20 } }) : null;
  return (
    <Card title="Find a wallet" subtitle="Search a player by username, email, PV id or user id">
      <FilterBar path="/wallet" keep={["tab"]} values={{ ...params, tab: "lookup" }} fields={[{ type: "search", name: "q", label: "Player", placeholder: "username, email, PV-XXXXXX or user id" }]} />
      {!q ? (
        <EmptyState title="Search for a player to open their wallet" />
      ) : !canSearch ? (
        <p className="text-sm">
          <Link className={buttonClass("outline")} href={`/wallet/${encodeURIComponent(q)}`}>
            Open wallet for user id {q} →
          </Link>
        </p>
      ) : res && !res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          rows={res?.ok ? res.data.items : []}
          rowKey={(r) => r.userId}
          rowHref={(r) => `/wallet/${r.userId}`}
          empty="No matching players"
          columns={[
            {
              header: "Player",
              sort: (r) => r.username,
              cell: (r) => (
                <div>
                  <Link href={`/wallet/${r.userId}`} className="font-medium hover:text-gold">
                    {r.username}
                  </Link>
                  <p className="font-mono text-[11px] text-subtle">{r.playerId}</p>
                </div>
              ),
            },
            { header: "Platform", cell: (r) => <PlatformBadge platform={r.signupPlatform} /> },
            { header: "Method", cell: (r) => <SignupMethodBadge method={r.signupMethod} /> },
            { header: "Balance", align: "right", sort: (r) => r.balance, cell: (r) => <span className="font-mono text-gold">{chips(r.balance)}</span> },
          ]}
        />
      )}
    </Card>
  );
}

async function Ledger({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminLedgerEntry>>(`${ADMIN_API}/wallet/ledger`, {
    query: {
      type: params.type,
      group: params.group,
      userId: params.userId,
      from: dayToMs(params.from),
      to: dayToMs(params.to, true),
      minAbsAmount: params.minAbsAmount,
      cursor: params.cursor,
      limit: 100,
    },
  });
  return (
    <Card title="Global ledger feed" subtitle="Newest first">
      <FilterBar
        path="/wallet"
        keep={["tab"]}
        values={{ ...params, tab: "ledger" }}
        fields={[
          { type: "select", name: "group", label: "Group", options: LEDGER_GROUPS },
          { type: "select", name: "type", label: "Type", options: LEDGER_TYPES },
          { type: "text", name: "userId", label: "User id" },
          { type: "text", name: "minAbsAmount", label: "Min |amount|", placeholder: "e.g. 100000" },
          { type: "date", name: "from", label: "From" },
          { type: "date", name: "to", label: "To" },
        ]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <LedgerTable rows={res.data.items} showUser />
          <CursorPagination path="/wallet" params={{ ...params, tab: "ledger" }} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}

async function Reconciliation() {
  const res = await tryApi<ReconciliationReport>(`${ADMIN_API}/wallet/reconciliation`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const r = res.data;
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Status" value={r.ok ? "Balanced" : "Mismatch"} tone={r.ok ? "teal" : "coral"} hint={`Checked ${dateTime(r.checkedAt)}`} />
        <StatCard label="Wallets" value={chips(r.wallets)} />
        <StatCard label="Transactions" value={chips(r.transactions)} />
        <StatCard label="Stored balances" value={chips(r.totalBalance)} tone="gold" />
        <StatCard label="Ledger sum" value={chips(r.ledgerSum)} tone={r.totalBalance === r.ledgerSum ? "default" : "coral"} />
      </div>
      <Card title="Wallets whose balance ≠ ledger sum">
        <DataTable
          rows={r.mismatches}
          rowKey={(m) => m.userId}
          rowHref={(m) => `/wallet/${m.userId}`}
          empty="No mismatches — every wallet balance equals its ledger sum"
          columns={[
            { header: "User", cell: (m) => <span className="font-mono text-xs">{m.userId}</span> },
            { header: "Stored", align: "right", sort: (m) => m.stored, cell: (m) => chips(m.stored) },
            { header: "Ledger", align: "right", sort: (m) => m.ledger, cell: (m) => chips(m.ledger) },
            { header: "Diff", align: "right", sort: (m) => m.diff, cell: (m) => <span className="font-mono text-coral">{signedChips(m.diff)}</span> },
          ]}
        />
      </Card>
    </>
  );
}

async function Debts() {
  const res = await tryApi<{ items: ChipDebtItem[]; totalDebt: number }>(`${ADMIN_API}/wallet/debts`);
  if (!res.ok) return <ErrorState error={res.error} />;
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total chip debt" value={chips(res.data.totalDebt)} tone={res.data.totalDebt > 0 ? "coral" : "teal"} />
        <StatCard label="Players in debt" value={chips(res.data.items.length)} />
      </div>
      <Card title="Chip debt" subtitle="Refunded purchases whose chips were already spent; repaid automatically from future credits">
        <DataTable
          rows={res.data.items}
          rowKey={(d) => d.userId}
          rowHref={(d) => `/wallet/${d.userId}`}
          empty="No players carry chip debt"
          columns={[
            { header: "Player", sort: (d) => d.username, cell: (d) => d.username ?? <span className="font-mono text-xs">{d.userId}</span> },
            { header: "Debt", align: "right", sort: (d) => d.debt, cell: (d) => <span className="font-mono text-coral">{chips(d.debt)}</span> },
            { header: "Balance", align: "right", sort: (d) => d.balance, cell: (d) => <span className="font-mono">{chips(d.balance)}</span> },
          ]}
        />
      </Card>
    </>
  );
}
