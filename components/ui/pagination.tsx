import Link from "next/link";
import { buttonClass } from "./button";
import { hrefWith } from "@/lib/params";

/** Cursor pagination: "first page" + "next" links that keep current filters. */
export function CursorPagination({
  path,
  params,
  nextCursor,
  cursorParam = "cursor",
  shown,
  total,
}: {
  path: string;
  params: Record<string, string>;
  nextCursor?: string | null;
  cursorParam?: string;
  shown?: number;
  total?: number | null;
}) {
  const onFirst = !params[cursorParam];
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-1 pt-3 text-xs text-muted">
      <span>
        {shown !== undefined && <>Showing {shown}</>}
        {total != null && <> of {total.toLocaleString("en-US")}</>}
      </span>
      <div className="flex gap-2">
        {!onFirst && (
          <Link className={buttonClass("outline", "sm")} href={hrefWith(path, params, { [cursorParam]: undefined })}>
            ⟲ First page
          </Link>
        )}
        {nextCursor ? (
          <Link className={buttonClass("outline", "sm")} href={hrefWith(path, params, { [cursorParam]: nextCursor })} rel="next">
            Next →
          </Link>
        ) : (
          <span className={buttonClass("ghost", "sm", "pointer-events-none opacity-40")} aria-disabled>
            End of results
          </span>
        )}
      </div>
    </div>
  );
}
