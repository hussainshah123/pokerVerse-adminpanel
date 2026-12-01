import type { Metadata } from "next";
import Link from "next/link";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import { ADMIN_ROLES, type AdminAuditEntry, type AdminUserView, type Page, type RoleMatrixResponse } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { CursorPagination } from "@/components/ui/pagination";
import { ErrorState } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { Badge, RoleBadge } from "@/components/ui/badge";
import { ActionDialog } from "@/components/ui/action-dialog";
import { dateTime, titleCase } from "@/lib/format";
import { flat, str, type SearchParams } from "@/lib/params";
import { opt } from "@/lib/options";
import { createAdmin, resetAdminPassword, updateAdmin } from "./actions";

export const metadata: Metadata = { title: "Admins & audit" };

const ROLE_OPTIONS = opt(ADMIN_ROLES);
const TARGET_TYPES = ["PLAYER", "ADMIN", "TABLE", "TABLE_TEMPLATE", "WALLET", "PURCHASE", "TOURNAMENT", "CLUB", "REWARDS", "EVENT", "NEWS", "BANNER", "BROADCAST", "TICKET", "SETTINGS", "APPEAL", "SYSTEM"];

export default async function AdminsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const params = flat(sp);
  const admin = await getAdmin();
  const tabs = [
    ...(can(admin, "admins.manage") ? [{ id: "users", label: "Admin users" }] : []),
    { id: "roles", label: "Role matrix" },
    ...(can(admin, "audit.read") ? [{ id: "audit", label: "Audit log" }] : []),
  ];
  const tab = tabs.find((t) => t.id === str(sp, "tab"))?.id ?? tabs[0].id;
  return (
    <>
      <PageHeader eyebrow="System" title="Admins & audit" description="Console accounts, role-based permissions and the immutable audit trail of every mutating action." />
      <Tabs tabs={tabs} active={tab} basePath="/admins" />
      {tab === "users" && <Users selfId={admin.id} />}
      {tab === "roles" && <Roles />}
      {tab === "audit" && <Audit params={params} />}
    </>
  );
}

async function Users({ selfId }: { selfId: string }) {
  const res = await tryApi<{ items: AdminUserView[] }>(`${ADMIN_API}/admins`);
  return (
    <Card
      actions={
        <ActionDialog
          action={createAdmin}
          label="Invite admin"
          title="Create admin account"
          description="A temporary password is generated and shown once. The new admin must change it at first sign-in."
          variant="primary"
          submitLabel="Create"
          fields={[
            { name: "email", label: "Email", type: "email", required: true, wide: true },
            { name: "name", label: "Name", required: true, minLength: 2 },
            { name: "role", label: "Role", type: "select", required: true, options: ROLE_OPTIONS, defaultValue: "SUPPORT" },
          ]}
        />
      }
    >
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <DataTable
          caption="Admin users"
          rows={res.data.items}
          rowKey={(a) => a.id}
          empty="No admins"
          columns={[
            {
              header: "Admin",
              sort: (a) => a.name,
              cell: (a) => (
                <div>
                  <p className="font-medium">
                    {a.name} {a.id === selfId && <Badge tone="gold">you</Badge>}
                  </p>
                  <p className="text-xs text-subtle">{a.email}</p>
                </div>
              ),
            },
            { header: "Role", sort: (a) => a.role, cell: (a) => <RoleBadge role={a.role} /> },
            {
              header: "Status",
              sort: (a) => (a.active ? 1 : 0),
              cell: (a) => (
                <div className="flex gap-1">
                  <Badge tone={a.active ? "teal" : "coral"}>{a.active ? "Active" : "Deactivated"}</Badge>
                  {a.mustChangePassword && <Badge tone="amber">Temp password</Badge>}
                </div>
              ),
            },
            { header: "Last login", sort: (a) => a.lastLoginAt ?? 0, cell: (a) => <span className="text-xs">{dateTime(a.lastLoginAt)}</span> },
            { header: "Created", sort: (a) => a.createdAt, cell: (a) => <span className="text-xs">{dateTime(a.createdAt)}</span> },
            {
              header: "",
              cell: (a) => (
                <div className="flex justify-end gap-1.5">
                  <ActionDialog
                    action={updateAdmin.bind(null, a.id)}
                    label="Edit"
                    title={`Edit ${a.name}`}
                    description={a.id === selfId ? "You cannot demote or deactivate yourself." : undefined}
                    variant="outline"
                    submitLabel="Save"
                    fields={[
                      { name: "name", label: "Name", required: true, defaultValue: a.name, wide: true },
                      { name: "role", label: "Role", type: "select", required: true, options: ROLE_OPTIONS, defaultValue: a.role },
                      { name: "active", label: "Active", type: "checkbox", defaultValue: a.active },
                    ]}
                  />
                  {a.id !== selfId && (
                    <ActionDialog
                      action={resetAdminPassword.bind(null, a.id)}
                      label="Reset password"
                      title={`Reset password for ${a.email}`}
                      description="Generates a new temporary password and signs them out at next request."
                      danger
                      variant="ghost"
                      submitLabel="Reset"
                    />
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </Card>
  );
}

async function Roles() {
  const res = await tryApi<RoleMatrixResponse>(`${ADMIN_API}/roles`);
  if (!res.ok) return <ErrorState error={res.error} />;
  const { roles, permissions, matrix } = res.data;
  return (
    <Card subtitle="Authoritative copy lives in the backend (admin-roles.ts). The backend enforces every permission; the console only hides what you can't use.">
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">Permissions by role</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 bg-panel py-2 pr-4 text-left text-[11px] font-medium tracking-wider text-muted uppercase">
                Permission
              </th>
              {roles.map((r) => (
                <th key={r} scope="col" className="px-2 py-2 text-center">
                  <RoleBadge role={r} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p} className="border-t border-line/60 hover:bg-emerald-deep/20">
                <th scope="row" className="sticky left-0 bg-panel py-1.5 pr-4 text-left font-mono text-xs font-normal text-ivory">
                  {p}
                </th>
                {roles.map((r) => {
                  const has = matrix[r]?.includes(p);
                  return (
                    <td key={r} className="px-2 py-1.5 text-center">
                      {has ? (
                        <span className="text-teal" aria-label="granted">
                          ●
                        </span>
                      ) : (
                        <span className="text-line-strong" aria-label="not granted">
                          ·
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

async function Audit({ params }: { params: Record<string, string> }) {
  const res = await tryApi<Page<AdminAuditEntry>>(`${ADMIN_API}/audit`, {
    query: { actor: params.actor, action: params.action, target: params.target, targetType: params.targetType, cursor: params.cursor, limit: 50 },
  });
  const p = { ...params, tab: "audit" };
  return (
    <Card>
      <FilterBar
        path="/admins"
        keep={["tab"]}
        values={p}
        fields={[
          { type: "text", name: "actor", label: "Actor", placeholder: "email or id" },
          { type: "text", name: "action", label: "Action prefix", placeholder: "PLAYER_, WALLET_ADJUST…" },
          { type: "text", name: "target", label: "Target id" },
          { type: "select", name: "targetType", label: "Target type", options: opt(TARGET_TYPES) },
        ]}
      />
      {!res.ok ? (
        <ErrorState error={res.error} />
      ) : (
        <>
          <DataTable
            dense
            caption="Audit log"
            rows={res.data.items}
            rowKey={(a) => a.id}
            empty="No audit entries"
            columns={[
              { header: "When", sort: (a) => a.at, cell: (a) => <span className="text-xs whitespace-nowrap">{dateTime(a.at)}</span> },
              {
                header: "Actor",
                sort: (a) => a.actor,
                cell: (a) => (
                  <div className="text-xs">
                    <p>{a.actor}</p>
                    {a.actorRole && <p className="text-subtle">{titleCase(a.actorRole)}</p>}
                  </div>
                ),
              },
              { header: "Action", sort: (a) => a.action, cell: (a) => <Badge tone={/BAN|SUSPEND|DELETE|CLOSE|ADJUST|CANCEL/.test(a.action) ? "coral" : "gold"}>{a.action}</Badge> },
              {
                header: "Target",
                sort: (a) => a.targetType,
                cell: (a) => (
                  <div className="text-xs">
                    <p className="text-muted">{titleCase(a.targetType)}</p>
                    {a.targetId &&
                      (a.targetType === "PLAYER" || a.targetType === "WALLET" ? (
                        <Link href={a.targetType === "WALLET" ? `/wallet/${a.targetId}` : `/players/${a.targetId}`} className="font-mono text-[11px] text-gold hover:underline">
                          {a.targetId}
                        </Link>
                      ) : (
                        <span className="font-mono text-[11px]">{a.targetId}</span>
                      ))}
                  </div>
                ),
              },
              { header: "Reason", cell: (a) => <span className="text-xs text-muted">{a.reason ?? "—"}</span> },
              {
                header: "Change",
                cell: (a) =>
                  a.before || a.after ? (
                    <details>
                      <summary className="cursor-pointer text-xs text-gold">diff</summary>
                      <div className="mt-1 grid max-w-xl grid-cols-2 gap-2">
                        <pre className="overflow-auto rounded bg-ink p-2 font-mono text-[10px] text-coral/90">{JSON.stringify(a.before, null, 1)}</pre>
                        <pre className="overflow-auto rounded bg-ink p-2 font-mono text-[10px] text-teal/90">{JSON.stringify(a.after, null, 1)}</pre>
                      </div>
                    </details>
                  ) : (
                    "—"
                  ),
              },
              { header: "IP", cell: (a) => <span className="font-mono text-[11px] text-subtle">{a.ip ?? "—"}</span> },
            ]}
          />
          <CursorPagination path="/admins" params={p} nextCursor={res.data.nextCursor} shown={res.data.items.length} total={res.data.total} />
        </>
      )}
    </Card>
  );
}
