import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API } from "@/lib/auth";
import type { AdminClubItem, Page } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { date, num } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Clubs" };

export default async function ClubsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const res = await tryApi<Page<AdminClubItem>>(`${ADMIN_API}/clubs`, { query: { q: str(sp, "q"), cursor: str(sp, "cursor"), limit: 50 } });
  return (
    <>
      <PageHeader eyebrow="Players" title="Clubs" description="Player clubs, their members and chat." />
      <Card>
        <FilterBar path="/clubs" values={params} fields={[{ type: "search", name: "q", label: "Search", placeholder: "club name or tag" }]} />
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <>
            <DataTable
              caption="Clubs"
              rows={res.data.items}
              rowKey={(r) => r.clubId}
              rowHref={(r) => `/clubs/${r.clubId}`}
              empty="No clubs"
              columns={[
                {
                  header: "Club",
                  sort: (r) => r.name,
                  cell: (r) => (
                    <div>
                      <Link href={`/clubs/${r.clubId}`} className="font-medium hover:text-gold">
                        <span className="mr-1.5 font-mono text-gold">[{r.tag}]</span>
                        {r.name}
                      </Link>
                      <p className="line-clamp-1 text-xs text-subtle">{r.description}</p>
                    </div>
                  ),
                },
                { header: "Visibility", sort: (r) => r.visibility, cell: (r) => <Badge tone={r.visibility === "PUBLIC" ? "teal" : "neutral"}>{r.visibility.toLowerCase()}</Badge> },
                { header: "Members", align: "right", sort: (r) => r.memberCount, cell: (r) => num(r.memberCount) },
                {
                  header: "Owner",
                  sort: (r) => r.ownerUsername,
                  cell: (r) => (
                    <Link href={`/players/${r.ownerId}`} className="hover:text-gold">
                      {r.ownerUsername ?? r.ownerId}
                    </Link>
                  ),
                },
                { header: "Created", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{date(r.createdAt)}</span> },
              ]}
            />
            <CursorPagination path="/clubs" params={params} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
          </>
        )}
      </Card>
    </>
  );
}
