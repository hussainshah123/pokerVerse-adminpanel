import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminProductItem, AdminPurchaseItem, AdminRefundItem, AdminSubscriptionItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { chips, dateTime, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";
import { dayToMs } from "../wallet/ledger";
import { resyncBilling } from "./actions";

export const metadata: Metadata = { title: "Billing" };

const TABS = [
  { id: "purchases", label: "Purchases" },
  { id: "refunds", label: "Refunds" },
  { id: "subscriptions", label: "VIP subscriptions" },
  { id: "catalog", label: "Catalog" },
];

function UserCell({ userId, username }: { userId: string; username: string | null }) {
  return (
    <Link href={`/players/${userId}`} className="hover:text-gold">
      {username ?? <span className="font-mono text-xs">{userId}</span>}
    </Link>
  );
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const tab = TABS.find((t) => t.id === str(sp, "tab"))?.id ?? "purchases";
  const admin = await getAdmin();
  return (
    <>
      <PageHeader
        eyebrow="Economy"
        title="Billing"
        description="Store purchases (App Store / Google Play), refunds and VIP subscriptions. Prices live in the stores; the console shows chip grants."
        actions={
          can(admin, "billing.sync") ? (
            <ActionDialog
              action={resyncBilling}
              label="Re-sync a player"
              title="Re-sync purchases from the store"
              description="Asks RevenueCat / the stores for this player's entitlements and grants anything missing (idempotent)."
              fields={[{ name: "userId", label: "User id", required: true, wide: true }]}
              submitLabel="Re-sync"
              size="md"
            />
          ) : undefined
        }
      />
      <Tabs tabs={TABS} active={tab} basePath="/billing" />
      {tab === "purchases" && <Purchases params={params} />}
      {tab === "refunds" && <Refunds params={params} />}
      {tab === "subscriptions" && <Subscriptions params={params} />}
      {tab === "catalog" && <Catalog />}
    </>
  );
}

async function Purchases({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminPurchaseItem>>(`${ADMIN_API}/billing/purchases`, {
    query: {
      userId: params.userId,
      productId: params.productId,
      store: params.store,
      status: params.status,
      from: dayToMs(params.from),
      to: dayToMs(params.to, true),
      cursor: params.cursor,
      limit: 50,
    },
  });
  const p = { ...params, tab: "purchases" };
  return (
    <Card>
      <FilterBar
        path="/billing"
        keep={["tab"]}
        values={p}
        fields={[
          { type: "text", name: "userId", label: "User id" },
          { type: "text", name: "productId", label: "Product id" },
          { type: "select", name: "store", label: "Store", options: opt(["APP_STORE", "PLAY_STORE", "TEST_STORE", "OTHER"]) },
          { type: "select", name: "status", label: "Status", options: opt(["FULFILLED", "REFUNDED"]) },
          { type: "date", name: "from", label: "From" },
          { type: "date", name: "to", label: "To" },
        ]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <DataTable
            caption="Purchases"
            rows={res.data.items}
            rowKey={(r) => `${r.transactionId}-${r.purchasedAt}`}
            empty="No purchases"
            columns={[
              { header: "When", sort: (r) => r.purchasedAt, cell: (r) => <span className="text-xs">{dateTime(r.purchasedAt)}</span> },
              { header: "Player", sort: (r) => r.username, cell: (r) => <UserCell userId={r.userId} username={r.username} /> },
              { header: "Product", sort: (r) => r.productId, cell: (r) => <span className="font-mono text-xs">{r.productId}</span> },
              { header: "Store", sort: (r) => r.store, cell: (r) => <Badge tone={r.store === "APP_STORE" ? "blue" : r.store === "PLAY_STORE" ? "emerald" : "neutral"}>{titleCase(r.store)}</Badge> },
              { header: "Chips", align: "right", sort: (r) => r.chips, cell: (r) => <span className="font-mono text-gold">{chips(r.chips)}</span> },
              { header: "Transaction", cell: (r) => <span className="font-mono text-[11px] text-muted">{r.transactionId}</span> },
              { header: "Status", sort: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
          <CursorPagination path="/billing" params={p} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}

async function Refunds({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminRefundItem>>(`${ADMIN_API}/billing/refunds`, { query: { cursor: params.cursor, limit: 50 } });
  if (!res.ok) return <ErrorState error={res.error} />;
  return (
    <Card subtitle="Store refunds reverse the chips; anything already spent becomes chip debt.">
      <DataTable
        caption="Refunds"
        rows={res.data.items}
        rowKey={(r) => `${r.transactionId}-${r.at}`}
        empty="No refunds"
        columns={[
          { header: "When", sort: (r) => r.at, cell: (r) => <span className="text-xs">{dateTime(r.at)}</span> },
          { header: "Player", sort: (r) => r.username, cell: (r) => <UserCell userId={r.userId} username={r.username} /> },
          { header: "Product", cell: (r) => <span className="font-mono text-xs">{r.productId}</span> },
          { header: "Chips", align: "right", sort: (r) => r.chips, cell: (r) => chips(r.chips) },
          { header: "Debited", align: "right", sort: (r) => r.debited, cell: (r) => <span className="font-mono text-coral">−{chips(r.debited)}</span> },
          { header: "New debt", align: "right", sort: (r) => r.debt, cell: (r) => <span className={r.debt > 0 ? "font-mono text-coral" : "font-mono"}>{chips(r.debt)}</span> },
          { header: "Transaction", cell: (r) => <span className="font-mono text-[11px] text-muted">{r.transactionId}</span> },
        ]}
      />
      <CursorPagination path="/billing" params={{ ...params, tab: "refunds" }} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
    </Card>
  );
}

async function Subscriptions({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminSubscriptionItem>>(`${ADMIN_API}/billing/subscriptions`, {
    query: { state: params.state, cursor: params.cursor, limit: 50 },
  });
  const p = { ...params, tab: "subscriptions" };
  return (
    <Card>
      <FilterBar path="/billing" keep={["tab"]} values={p} fields={[{ type: "select", name: "state", label: "State", options: opt(["ACTIVE", "GRACE", "EXPIRED"]) }]} />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <DataTable
            caption="VIP subscriptions"
            rows={res.data.items}
            rowKey={(r) => `${r.userId}-${r.productId}`}
            empty="No subscriptions"
            columns={[
              { header: "Player", sort: (r) => r.username, cell: (r) => <UserCell userId={r.userId} username={r.username} /> },
              { header: "Product", cell: (r) => <span className="font-mono text-xs">{r.productId ?? "—"}</span> },
              { header: "State", sort: (r) => r.state, cell: (r) => <StatusBadge status={r.state} tone={r.state === "ACTIVE" ? "teal" : r.state === "GRACE" ? "amber" : "neutral"} /> },
              { header: "Period", cell: (r) => titleCase(r.periodType) },
              { header: "Store", cell: (r) => (r.store ? <Badge>{titleCase(r.store)}</Badge> : "—") },
              { header: "Expires", sort: (r) => r.expiresAt ?? Infinity, cell: (r) => <span className="text-xs">{r.expiresAt ? dateTime(r.expiresAt) : "Never"}</span> },
              {
                header: "Flags",
                cell: (r) => (
                  <div className="flex flex-wrap gap-1">
                    {r.willRenew ? <Badge tone="teal">Renews</Badge> : <Badge>No renew</Badge>}
                    {r.billingIssue && <Badge tone="coral">Billing issue</Badge>}
                    {r.isSandbox && <Badge tone="violet">Sandbox</Badge>}
                  </div>
                ),
              },
            ]}
          />
          <CursorPagination path="/billing" params={p} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}

async function Catalog() {
  const res = await tryApi<{ items: AdminProductItem[] }>(`${ADMIN_API}/billing/products`);
  if (!res.ok) return <ErrorState error={res.error} />;
  return (
    <Card subtitle="Product ids configured in the backend. Prices are managed in App Store Connect / Google Play Console.">
      <DataTable
        caption="Product catalog"
        rows={res.data.items}
        rowKey={(r) => r.productId}
        empty="No products"
        columns={[
          { header: "Product id", sort: (r) => r.productId, cell: (r) => <span className="font-mono text-sm">{r.productId}</span> },
          { header: "Kind", sort: (r) => r.kind, cell: (r) => <Badge tone={r.kind === "VIP" ? "gold" : r.kind === "COSMETIC" ? "violet" : "teal"}>{titleCase(r.kind)}</Badge> },
          { header: "Chips", align: "right", sort: (r) => r.chips, cell: (r) => <span className="font-mono text-gold">{chips(r.chips)}</span> },
          { header: "Badge", cell: (r) => r.badge ?? "—" },
          { header: "Unlocks", cell: (r) => r.itemId ?? "—" },
        ]}
      />
    </Card>
  );
}
