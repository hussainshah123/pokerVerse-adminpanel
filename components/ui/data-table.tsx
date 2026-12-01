import { Fragment, type ReactNode } from "react";
import { SortableTable, type ClientRow } from "./sortable-table";
import { EmptyState } from "./states";

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** Provide to make the column sortable (client-side, within the current page). */
  sort?: (row: T) => string | number | null | undefined;
  align?: "left" | "right" | "center";
  className?: string;
}

/** Server-side table definition that hands pre-rendered cells to the client sorter. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  rowHref,
  empty = "No results",
  emptyHint,
  dense,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T, index: number) => string;
  rowHref?: (row: T) => string | undefined;
  empty?: string;
  emptyHint?: ReactNode;
  dense?: boolean;
  caption?: string;
}) {
  if (!rows.length) return <EmptyState title={empty}>{emptyHint}</EmptyState>;
  const clientRows: ClientRow[] = rows.map((r, i) => ({
    key: rowKey(r, i),
    cells: columns.map((c, ci) => <Fragment key={ci}>{c.cell(r)}</Fragment>),
    sort: columns.map((c) => (c.sort ? (c.sort(r) ?? null) : null)),
    href: rowHref?.(r),
  }));
  return (
    <SortableTable
      dense={dense}
      caption={caption}
      columns={columns.map((c) => ({ header: c.header, align: c.align, sortable: !!c.sort, className: c.className }))}
      rows={clientRows}
    />
  );
}
