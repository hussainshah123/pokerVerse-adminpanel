import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminLedgerEntry, AdminWalletView, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { ActionDialog } from "@/components/ui/action-dialog";
import { buttonClass } from "@/components/ui/button";
import { chips } from "@/lib/format";
import { flat, type SearchParams } from "@/lib/params";
import { LEDGER_GROUPS, LEDGER_TYPES, dayToMs } from "../ledger";
import { LedgerTable } from "../ledger-table";
import { adjustWallet } from "../actions";

export default async function UserWalletPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ userId }, sp] = await Promise.all([params, searchParams]);
  const q = flat(sp);
  const uid = encodeURIComponent(userId);
  const [admin, wallet, tx] = await Promise.all([
    getAdmin(),
    tryApi<AdminWalletView>(`${ADMIN_API}/wallet/users/${uid}`),
    tryApi<Page<AdminLedgerEntry>>(`${ADMIN_API}/wallet/users/${uid}/transactions`, {
      query: { type: q.type, group: q.group, from: dayToMs(q.from), to: dayToMs(q.to, true), cursor: q.cursor, limit: 50 },
    }),
  ]);
  const path = `/wallet/${userId}`;

  if (!wallet.ok) {
    return (
      <>
        <PageHeader title="Wallet" back={{ href: "/wallet", label: "Wallet" }} />
        <ErrorState error={wallet.error} />
      </>
    );
  }
  const w = wallet.data;
  // A fresh key per render: re-submitting the same dialog (double click,
  // retry after a timeout) replays instead of posting twice.
  const idempotencyKey = `console:${crypto.randomUUID()}`;

  return (
    <>
      <PageHeader
        back={{ href: "/wallet", label: "Wallet" }}
        eyebrow="Wallet"
        title={w.username ?? userId}
        description={<span className="font-mono text-xs">{w.userId}</span>}
        actions={
          <>
            {can(admin, "players.read") && (
              <Link href={`/players/${w.userId}`} className={buttonClass("outline", "sm")}>
                Player profile
              </Link>
            )}
            {can(admin, "wallet.adjust") && (
              <ActionDialog
                action={adjustWallet.bind(null, w.userId)}
                label="Compensating adjustment"
                title="Post a compensating adjustment"
                description={
                  <>
                    Creates an <code className="font-mono">ADMIN_ADJUSTMENT</code> ledger row. A debit cannot take the balance below zero. Current balance:{" "}
                    <span className="font-mono text-gold">{chips(w.balance)}</span>
                  </>
                }
                variant="primary"
                danger
                requireReason
                confirmPhrase="ADJUST"
                hidden={{ idempotencyKey }}
                fields={[
                  {
                    name: "direction",
                    label: "Direction",
                    type: "select",
                    required: true,
                    defaultValue: "credit",
                    options: [
                      { value: "credit", label: "Credit (+)" },
                      { value: "debit", label: "Debit (−)" },
                    ],
                  },
                  { name: "amount", label: "Chips", type: "number", required: true, min: 1, max: 10_000_000, step: 1 },
                ]}
              />
            )}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard label="Balance" value={chips(w.balance)} tone="gold" hint={`version ${w.version}`} />
        <StatCard label="On tables" value={chips(w.chipsOnTables)} tone="teal" />
        <StatCard label="Chip debt" value={chips(w.chipDebt)} tone={w.chipDebt > 0 ? "coral" : "default"} />
        <StatCard label="In (30d)" value={chips(w.last30Days.in)} />
        <StatCard label="Out (30d)" value={chips(w.last30Days.out)} />
        <StatCard label="Purchased (life)" value={chips(w.lifetimePurchasedChips)} />
        <StatCard label="Rewards (life)" value={chips(w.lifetimeRewardChips)} />
      </div>
      <Card title="Transactions" className="mt-4">
        <FilterBar
          path={path}
          values={q}
          fields={[
            { type: "select", name: "group", label: "Group", options: LEDGER_GROUPS },
            { type: "select", name: "type", label: "Type", options: LEDGER_TYPES },
            { type: "date", name: "from", label: "From" },
            { type: "date", name: "to", label: "To" },
          ]}
        />
        {!tx.ok ? (
          <ErrorState error={tx.error} />
        ) : (
          <>
            <LedgerTable rows={tx.data.items} />
            <CursorPagination path={path} params={q} nextCursor={tx.data.nextCursor} shown={tx.data.items.length} total={tx.data.total} />
          </>
        )}
      </Card>
    </>
  );
}
