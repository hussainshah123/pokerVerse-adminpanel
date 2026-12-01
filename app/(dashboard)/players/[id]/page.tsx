import Link from "next/link";
import { CountryCell } from "@/components/country";
import { countryName, flag } from "@/lib/countries";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { AdminPlayerDetail } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, KeyValue, StatCard } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Badge, PlatformBadge, SignupMethodBadge, StatusBadge } from "@/components/ui/badge";
import { ActionDialog, ActionForm } from "@/components/ui/action-dialog";
import { buttonClass } from "@/components/ui/button";
import { chips, date, dateTime, num, signedChips, titleCase } from "@/lib/format";
import { SUSPEND_CATEGORIES } from "@/lib/options";
import { addNote, banPlayer, forceLogout, resetUsername, suspendPlayer, unsuspendPlayer } from "../actions";

export default async function PlayerDetailPage({ params }: PageProps<"/players/[id]">) {
  const { id } = await params;
  const [admin, res] = await Promise.all([getAdmin(), tryApi<AdminPlayerDetail>(`${ADMIN_API}/players/${encodeURIComponent(id)}`)]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Player" back={{ href: "/players", label: "Players" }} />
        <ErrorState error={res.error} />
      </>
    );
  }
  const d = res.data;
  const p = d.player;
  const restricted = p.status === "SUSPENDED" || p.status === "BANNED";

  return (
    <>
      <PageHeader
        back={{ href: "/players", label: "Players" }}
        eyebrow={<span className="font-mono">{p.playerId}</span>}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {p.username}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-sans text-xs ${p.online ? "bg-teal/10 text-teal" : "bg-panel-2 text-muted"}`}
            >
              <span className={`size-1.5 rounded-full ${p.online ? "live-dot bg-teal" : "bg-subtle"}`} aria-hidden />
              {p.online ? "Online" : "Offline"}
            </span>
          </span>
        }
        description={
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-subtle">Came from</span>
            <PlatformBadge platform={p.signupPlatform} size="lg" />
            <span className="text-xs text-subtle">signed up with</span>
            <SignupMethodBadge method={p.signupMethod} size="lg" />
            {p.linkedMethods.map((l) => (
              <span key={`${l.method}-${l.at}`} className="inline-flex items-center gap-1 text-xs text-subtle" title={`Linked ${dateTime(l.at)}`}>
                + <SignupMethodBadge method={l.method} />
              </span>
            ))}
            <StatusBadge status={p.status} />
            {p.vip && <Badge tone="gold">VIP</Badge>}
            {p.isGuest && <Badge>Guest</Badge>}
            {p.emailVerified && <Badge tone="emerald">Email verified</Badge>}
          </div>
        }
        actions={
          <>
            {can(admin, "wallet.read") && (
              <Link href={`/wallet/${p.userId}`} className={buttonClass("outline", "sm")}>
                Wallet
              </Link>
            )}
            {can(admin, "moderation.read") && (
              <Link href={`/moderation?tab=case&user=${p.userId}`} className={buttonClass("outline", "sm")}>
                Moderation case
              </Link>
            )}
            {can(admin, "players.support") && (
              <>
                <ActionDialog
                  action={forceLogout.bind(null, p.userId)}
                  label="Force logout"
                  title="Force logout"
                  description="Revokes every session and refresh token for this player on all devices."
                  requireReason
                />
                <ActionDialog
                  action={resetUsername.bind(null, p.userId)}
                  label="Reset username"
                  title="Reset username"
                  description={`Replaces “${p.username}” with a generated name. The player can choose a new one.`}
                  requireReason
                />
              </>
            )}
            {can(admin, "players.suspend") &&
              (restricted ? (
                <ActionDialog
                  action={unsuspendPlayer.bind(null, p.userId)}
                  label="Lift suspension"
                  title="Lift suspension / ban"
                  variant="primary"
                  requireReason
                />
              ) : (
                <>
                  <ActionDialog
                    action={suspendPlayer.bind(null, p.userId)}
                    label="Suspend"
                    title={`Suspend ${p.username}`}
                    description="The reason is shown to the player and can be appealed."
                    danger
                    requireReason
                    fields={[
                      { name: "durationHours", label: "Duration (hours)", type: "number", required: true, min: 1, max: 2160, defaultValue: 24, help: "1 h – 90 days" },
                      { name: "category", label: "Category", type: "select", required: true, options: SUSPEND_CATEGORIES, defaultValue: "OTHER" },
                    ]}
                  />
                  <ActionDialog
                    action={banPlayer.bind(null, p.userId)}
                    label="Ban"
                    title={`Permanently ban ${p.username}`}
                    description="Permanent until lifted or overturned on appeal. The reason is shown to the player."
                    danger
                    requireReason
                    confirmPhrase={p.username}
                    fields={[{ name: "category", label: "Category", type: "select", required: true, options: SUSPEND_CATEGORIES, defaultValue: "OTHER" }]}
                  />
                </>
              ))}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Balance" value={chips(d.wallet.balance)} tone="gold" />
        <StatCard label="Chip debt" value={chips(d.wallet.chipDebt)} tone={d.wallet.chipDebt > 0 ? "coral" : "default"} />
        <StatCard label="Purchased (lifetime)" value={chips(d.wallet.lifetimePurchasedChips)} />
        <StatCard label="Level" value={num(d.progression?.level ?? p.level)} hint={d.progression ? `${num(d.progression.xp)} XP` : undefined} />
        <StatCard label="Hands played" value={num(d.progression?.handsPlayed)} hint={d.progression ? `${num(d.progression.handsWon)} won` : undefined} />
        <StatCard label="Active days (90d)" value={num(p.activeDays90)} tone="teal" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Acquisition & sign-in" subtitle="Where this player came from and how they sign in" className="xl:col-span-2">
          <KeyValue
            items={[
              ["Sign-up platform", <PlatformBadge key="sp" platform={p.signupPlatform} />],
              ["Sign-up method", <SignupMethodBadge key="sm" method={p.signupMethod} />],
              ["Sign-up app version", p.signupAppVersion ?? "—"],
              ["Joined", dateTime(p.createdAt)],
              ["Last login", dateTime(p.lastLoginAt)],
              ["Last login platform", p.lastLoginPlatform ? <PlatformBadge key="lp" platform={p.lastLoginPlatform} /> : "—"],
              ["Last login method", p.lastLoginMethod ? titleCase(p.lastLoginMethod) : "—"],
              ["Last login app version", p.lastLoginAppVersion ?? "—"],
              ["Last seen", dateTime(p.lastSeenAt)],
              ["Linked providers", p.linkedProviders.length ? p.linkedProviders.join(", ") : "—"],
              ["Has password", p.hasPassword ? "Yes" : "No"],
              ["Linked later", p.linkedMethods.length ? p.linkedMethods.map((l) => `${titleCase(l.method)} (${date(l.at)})`).join(", ") : "—"],
            ]}
          />
        </Card>
        <Card title="Profile">
          <KeyValue
            items={[
              ["User id", <code key="u" className="font-mono text-xs">{p.userId}</code>],
              ["Email", p.email ?? "—"],
              ["Country (profile)", p.country ? `${flag(p.country)} ${countryName(p.country)}` : "Not set"],
              ["Playing from", <CountryCell key="cc" country={p.lastCountry} source={p.countrySource} seen={p.countriesSeen} />],
              ["Signed up from", p.signupCountry ? `${flag(p.signupCountry)} ${countryName(p.signupCountry)}` : "—"],
              ["Birth year", p.birthYear ?? "—"],
              ["Profile completed", p.profileCompleted ? "Yes" : "No"],
              ["Username changed", dateTime(p.usernameChangedAt)],
              ["Friends", num(d.friendsCount)],
              [
                "Club",
                d.club ? (
                  <Link key="c" href={`/clubs/${d.club.clubId}`} className="text-gold hover:underline">
                    [{d.club.tag}] {d.club.name} · {titleCase(d.club.role)}
                  </Link>
                ) : (
                  "—"
                ),
              ],
              ["VIP", d.vip.active ? `${d.vip.productId ?? "VIP"} until ${date(d.vip.expiresAt)}` : "No"],
              ["Tournaments played", num(d.progression?.tournamentsPlayed)],
            ]}
          />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card
          title="Recent wallet activity"
          actions={
            can(admin, "wallet.read") ? (
              <Link href={`/wallet/${p.userId}`} className="text-xs text-gold hover:underline">
                Full ledger →
              </Link>
            ) : undefined
          }
        >
          <DataTable
            dense
            rows={d.wallet.recent}
            rowKey={(r) => r.id}
            empty="No transactions"
            columns={[
              { header: "When", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{dateTime(r.createdAt)}</span> },
              { header: "Type", sort: (r) => r.type, cell: (r) => <Badge>{titleCase(r.type)}</Badge> },
              {
                header: "Amount",
                align: "right",
                sort: (r) => r.amount,
                cell: (r) => <span className={`font-mono ${r.amount < 0 ? "text-coral" : "text-teal"}`}>{signedChips(r.amount)}</span>,
              },
              { header: "Balance", align: "right", sort: (r) => r.balanceAfter, cell: (r) => <span className="font-mono">{chips(r.balanceAfter)}</span> },
            ]}
          />
        </Card>
        <Card title="Purchases">
          <DataTable
            dense
            rows={d.purchases}
            rowKey={(r) => r.transactionId}
            empty="No purchases"
            columns={[
              { header: "When", sort: (r) => r.purchasedAt, cell: (r) => <span className="text-xs">{dateTime(r.purchasedAt)}</span> },
              { header: "Product", sort: (r) => r.productId, cell: (r) => r.productId },
              { header: "Store", cell: (r) => <Badge>{titleCase(r.store)}</Badge> },
              { header: "Chips", align: "right", sort: (r) => r.chips, cell: (r) => chips(r.chips) },
              { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </Card>
        <Card title="Sessions" subtitle="Active refresh sessions">
          <DataTable
            dense
            rows={d.sessions}
            rowKey={(r) => r.id}
            empty="No active sessions"
            columns={[
              { header: "Device", sort: (r) => r.deviceName, cell: (r) => r.deviceName },
              { header: "Method", cell: (r) => <SignupMethodBadge method={r.method} /> },
              { header: "Created", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{dateTime(r.createdAt)}</span> },
              { header: "Last used", sort: (r) => r.lastUsedAt, cell: (r) => <span className="text-xs">{dateTime(r.lastUsedAt)}</span> },
            ]}
          />
        </Card>
        <Card title="Seated at tables">
          {d.tables.length ? (
            <ul className="space-y-2 text-sm">
              {d.tables.map((t) => (
                <li key={t.tableId} className="flex items-center justify-between">
                  <Link href={`/games/${t.tableId}`} className="text-gold hover:underline">
                    {t.name}
                  </Link>
                  <span className="text-xs text-muted">
                    {titleCase(t.kind)} · seat {t.seat}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Not seated anywhere" />
          )}
        </Card>
        <Card title="Suspension history">
          <DataTable
            dense
            rows={d.suspensions}
            rowKey={(r) => r.suspensionId}
            empty="No suspensions"
            columns={[
              { header: "Started", sort: (r) => r.startedAt, cell: (r) => <span className="text-xs">{dateTime(r.startedAt)}</span> },
              { header: "Category", cell: (r) => <Badge tone="coral">{titleCase(r.category)}</Badge> },
              { header: "Reason", cell: (r) => <span className="line-clamp-2 text-xs">{r.reason}</span> },
              { header: "Until", cell: (r) => <span className="text-xs">{r.permanent ? "Permanent" : dateTime(r.until)}</span> },
              { header: "By", cell: (r) => <span className="text-xs">{r.by}</span> },
              {
                header: "Lifted",
                cell: (r) => (r.liftedAt ? <span className="text-xs text-teal">{date(r.liftedAt)}</span> : r.appealStatus ? <StatusBadge status={r.appealStatus} /> : "—"),
              },
            ]}
          />
        </Card>
        <Card title="Reports">
          <DataTable
            dense
            rows={[...d.reportsAgainst.map((r) => ({ ...r, dir: "Against" as const })), ...d.reportsFiled.map((r) => ({ ...r, dir: "Filed" as const }))]}
            rowKey={(r) => `${r.dir}-${r.reportId}`}
            empty="No reports"
            columns={[
              { header: "", cell: (r) => <Badge tone={r.dir === "Against" ? "coral" : "neutral"}>{r.dir}</Badge> },
              { header: "When", sort: (r) => r.createdAt, cell: (r) => <span className="text-xs">{dateTime(r.createdAt)}</span> },
              { header: "Reason", cell: (r) => titleCase(r.reason) },
              { header: "Details", cell: (r) => <span className="line-clamp-2 text-xs text-muted">{r.details ?? "—"}</span> },
              { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </Card>
        <Card title="Support tickets">
          {d.tickets.length ? (
            <ul className="divide-y divide-line text-sm">
              {d.tickets.map((t) => (
                <li key={t.ticketId} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/support/${t.ticketId}`} className="truncate text-ivory hover:text-gold">
                    {t.subject}
                  </Link>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={t.status} />
                    <span className="text-xs text-subtle">{date(t.updatedAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No tickets" />
          )}
        </Card>
        <Card title="Internal notes" subtitle="Visible to staff only">
          {d.notes.length ? (
            <ul className="mb-4 space-y-2">
              {d.notes.map((n) => (
                <li key={n.id} className="rounded-md border border-line bg-panel-2/60 p-3 text-sm">
                  <p className="whitespace-pre-wrap text-ivory">{n.text}</p>
                  <p className="mt-1 text-[11px] text-subtle">
                    {n.by} · {dateTime(n.at)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-sm text-muted">No notes yet.</p>
          )}
          {can(admin, "players.support") && (
            <ActionForm
              action={addNote.bind(null, p.userId)}
              submitLabel="Add note"
              fields={[{ name: "text", label: "New note", type: "textarea", required: true, placeholder: "Context for other staff…" }]}
            />
          )}
        </Card>
      </div>
    </>
  );
}
