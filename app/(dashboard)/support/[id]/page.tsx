import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminTicketDetail } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, KeyValue } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog, ActionForm } from "@/components/ui/action-dialog";
import { buttonClass } from "@/components/ui/button";
import { dateTime, titleCase } from "@/lib/format";
import { assignTicket, replyTicket, setTicketStatus } from "../actions";

export default async function TicketPage({ params }: PageProps<"/support/[id]">) {
  const { id } = await params;
  const [admin, res] = await Promise.all([getAdmin(), tryApi<AdminTicketDetail>(`${ADMIN_API}/support/tickets/${encodeURIComponent(id)}`)]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Ticket" back={{ href: "/support", label: "Support" }} />
        <ErrorState error={res.error} />
      </>
    );
  }
  const t = res.data;
  const reply = can(admin, "support.reply");
  const mine = t.assignedTo?.adminId === admin.id;
  return (
    <>
      <PageHeader
        back={{ href: "/support", label: "Support" }}
        eyebrow={<span className="font-mono">{t.ticketId}</span>}
        title={t.subject}
        description={
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusBadge status={t.status} tone={t.status === "OPEN" ? "amber" : t.status === "ANSWERED" ? "teal" : "neutral"} />
            <Badge>{titleCase(t.category)}</Badge>
            <span className="text-xs">opened {dateTime(t.createdAt)}</span>
          </div>
        }
        actions={
          reply ? (
            <>
              {!mine && <ActionDialog action={assignTicket.bind(null, t.ticketId, admin.id)} label="Assign to me" title="Assign this ticket to yourself" submitLabel="Assign" />}
              {t.assignedTo && <ActionDialog action={assignTicket.bind(null, t.ticketId, null)} label="Unassign" title="Unassign ticket" variant="ghost" submitLabel="Unassign" />}
              {t.status !== "CLOSED" ? (
                <ActionDialog action={setTicketStatus.bind(null, t.ticketId, "CLOSED")} label="Close" title="Close ticket" description="The player can still reopen it by replying." variant="outline" submitLabel="Close ticket" />
              ) : (
                <ActionDialog action={setTicketStatus.bind(null, t.ticketId, "OPEN")} label="Reopen" title="Reopen ticket" variant="outline" submitLabel="Reopen" />
              )}
            </>
          ) : undefined
        }
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Conversation" className="xl:col-span-2">
          <ol className="space-y-3">
            {t.thread.map((m, i) => (
              <li key={i} className={`flex ${m.from === "SUPPORT" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${m.from === "SUPPORT" ? "rounded-br-sm border border-emerald-royal bg-emerald-deep/70" : "rounded-bl-sm border border-line bg-panel-2"}`}
                >
                  <p className="mb-1 text-[11px] text-muted">
                    {m.from === "SUPPORT" ? "Support" : (t.username ?? "Player")} · {dateTime(m.at)}
                  </p>
                  <p className="whitespace-pre-wrap text-ivory">{m.text}</p>
                </div>
              </li>
            ))}
          </ol>
          {reply && (
            <div className="mt-5 border-t border-line pt-4">
              <ActionForm
                action={replyTicket.bind(null, t.ticketId)}
                submitLabel="Send reply"
                fields={[
                  { name: "text", label: "Reply (visible to the player)", type: "textarea", required: true, rows: 5 },
                  {
                    name: "status",
                    label: "Then mark as",
                    type: "select",
                    defaultValue: "ANSWERED",
                    options: [
                      { value: "ANSWERED", label: "Answered (awaiting player)" },
                      { value: "OPEN", label: "Keep open" },
                      { value: "CLOSED", label: "Closed" },
                    ],
                  },
                ]}
              />
            </div>
          )}
        </Card>
        <Card title="Details">
          <KeyValue
            items={[
              ["Player", <Link key="p" href={`/players/${t.userId}`} className="text-gold hover:underline">{t.username ?? t.userId}</Link>],
              ["Assignee", t.assignedTo?.email ?? "Unassigned"],
              ["Messages", t.messages],
              ["Last message from", titleCase(t.lastMessageFrom)],
              ["Updated", dateTime(t.updatedAt)],
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            {can(admin, "wallet.read") && (
              <Link href={`/wallet/${t.userId}`} className={buttonClass("outline", "sm")}>
                Wallet
              </Link>
            )}
            {can(admin, "billing.read") && (
              <Link href={`/billing?tab=purchases&userId=${t.userId}`} className={buttonClass("outline", "sm")}>
                Purchases
              </Link>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
