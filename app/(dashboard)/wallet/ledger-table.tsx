import Link from "next/link";
import type { AdminLedgerEntry } from "@/lib/admin.contracts";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { chips, dateTime, shortId, signedChips, titleCase } from "@/lib/format";

export function LedgerTable({ rows, showUser }: { rows: AdminLedgerEntry[]; showUser?: boolean }) {
  return (
    <DataTable
      dense
      caption="Ledger entries"
      rows={rows}
      rowKey={(r) => r.id}
      empty="No ledger entries"
      columns={[
        { header: "When", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs whitespace-nowrap">{dateTime(r.createdAt)}</span> },
        ...(showUser
          ? [
              {
                header: "User",
                sort: (r: AdminLedgerEntry) => r.userId,
                cell: (r: AdminLedgerEntry) => (
                  <Link href={`/wallet/${r.userId}`} className="font-mono text-xs text-gold hover:underline">
                    {shortId(r.userId, 10)}
                  </Link>
                ),
              },
            ]
          : []),
        { header: "Type", sort: (r) => r.type, cell: (r) => <Badge tone={r.type.includes("ADMIN") ? "gold" : r.type.includes("REFUND") ? "coral" : "neutral"}>{titleCase(r.type)}</Badge> },
        {
          header: "Amount",
          align: "right",
          sort: (r) => r.amount,
          cell: (r) => <span className={`font-mono ${r.amount < 0 ? "text-coral" : "text-teal"}`}>{signedChips(r.amount)}</span>,
        },
        { header: "Balance after", align: "right", sort: (r) => r.balanceAfter, cell: (r) => <span className="font-mono">{chips(r.balanceAfter)}</span> },
        { header: "Reference", cell: (r) => <span className="font-mono text-[11px] break-all text-muted">{r.reference}</span> },
      ]}
    />
  );
}
