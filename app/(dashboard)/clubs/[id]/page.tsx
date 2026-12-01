import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminClubDetail, AdminClubMessage } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { date, dateTime, num, titleCase } from "@/lib/format";
import { clearPin, deleteClub, deleteMessage, removeMember } from "../actions";

export default async function ClubDetailPage({ params }: PageProps<"/clubs/[id]">) {
  const { id } = await params;
  const [admin, res] = await Promise.all([getAdmin(), tryApi<AdminClubDetail>(`${ADMIN_API}/clubs/${encodeURIComponent(id)}`)]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Club" back={{ href: "/clubs", label: "Clubs" }} />
        <ErrorState error={res.error} />
      </>
    );
  }
  const c = res.data;
  const mod = can(admin, "clubs.moderate");

  return (
    <>
      <PageHeader
        back={{ href: "/clubs", label: "Clubs" }}
        eyebrow={<span className="font-mono">{c.clubId}</span>}
        title={
          <>
            <span className="mr-2 font-mono text-gold">[{c.tag}]</span>
            {c.name}
          </>
        }
        description={c.description}
        actions={
          mod ? (
            <ActionDialog
              action={deleteClub.bind(null, c.clubId)}
              label="Delete club"
              title={`Delete ${c.name}`}
              description="Disbands the club for all members and removes its chat. This cannot be undone."
              danger
              requireReason
              confirmPhrase={c.tag}
            />
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Members" value={num(c.memberCount)} tone="gold" />
        <StatCard label="Visibility" value={titleCase(c.visibility)} />
        <StatCard label="Owner" value={<span className="text-base">{c.ownerUsername ?? c.ownerId}</span>} />
        <StatCard label="Created" value={<span className="text-base">{date(c.createdAt)}</span>} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Members">
          <DataTable
            dense
            rows={c.members}
            rowKey={(m) => m.userId}
            empty="No members"
            columns={[
              { header: "Player", sort: (m) => m.username, cell: (m) => <Link href={`/players/${m.userId}`} className="hover:text-gold">{m.username}</Link> },
              { header: "Role", sort: (m) => m.role, cell: (m) => <Badge tone={m.role === "OWNER" ? "gold" : m.role === "ADMIN" || m.role === "OFFICER" ? "teal" : "neutral"}>{titleCase(m.role)}</Badge> },
              { header: "Joined", sort: (m) => m.joinedAt, cell: (m) => <span className="text-xs">{date(m.joinedAt)}</span> },
              { header: "Last chat", sort: (m) => m.lastChatAt ?? 0, cell: (m) => <span className="text-xs">{dateTime(m.lastChatAt)}</span> },
              {
                header: "",
                cell: (m) =>
                  mod && m.role !== "OWNER" ? (
                    <ActionDialog action={removeMember.bind(null, c.clubId, m.userId)} label="Remove" title={`Remove ${m.username} from ${c.name}`} danger variant="ghost" requireReason />
                  ) : null,
              },
            ]}
          />
        </Card>
        <Card
          title="Chat"
          subtitle="Latest 50 messages"
          actions={
            mod && c.pinned ? <ActionDialog action={clearPin.bind(null, c.clubId)} label="Clear pin" title="Clear pinned message" variant="outline" requireReason /> : undefined
          }
        >
          {c.pinned && (
            <ul className="mb-3">
              <p className="mb-1 text-[11px] tracking-wider text-gold-dim uppercase">Pinned</p>
              <Message m={c.pinned} pinned clubId={c.clubId} mod={mod} />
            </ul>
          )}
          {c.recentMessages.length ? (
            <ul className="max-h-[560px] space-y-0.5 overflow-y-auto">
              {c.recentMessages.map((m) => (
                <Message key={m.messageId} m={m} clubId={c.clubId} mod={mod} />
              ))}
            </ul>
          ) : (
            <EmptyState title="No messages" />
          )}
        </Card>
      </div>
    </>
  );
}

function Message({ m, pinned, clubId, mod }: { m: AdminClubMessage; pinned?: boolean; clubId: string; mod: boolean }) {
  return (
    <li className={`flex gap-3 rounded-md px-3 py-2 ${pinned ? "border border-gold/30 bg-gold/5" : "hover:bg-panel-2/60"}`}>
      <div className="min-w-0 flex-1">
        <p className="text-xs">
          {m.kind === "SYSTEM" ? (
            <span className="text-subtle">System</span>
          ) : m.fromId ? (
            <Link href={`/players/${m.fromId}`} className="font-medium text-gold hover:underline">
              {m.fromUsername ?? m.fromId}
            </Link>
          ) : (
            <span className="text-muted">{m.fromUsername ?? "—"}</span>
          )}
          <span className="ml-2 text-subtle">{dateTime(m.createdAt)}</span>
          <span className="ml-2 font-mono text-[10px] text-subtle">#{m.seq}</span>
        </p>
        <p className={`mt-0.5 text-sm break-words whitespace-pre-wrap ${m.deleted ? "text-subtle italic" : "text-ivory"}`}>{m.deleted ? "message deleted" : m.text}</p>
      </div>
      {mod && !m.deleted && m.kind === "TEXT" && !pinned && (
        <ActionDialog
          action={deleteMessage.bind(null, clubId, m.messageId)}
          label="Delete"
          title="Delete chat message"
          description={<span className="line-clamp-3">“{m.text}”</span>}
          danger
          variant="ghost"
          requireReason
        />
      )}
    </li>
  );
}
