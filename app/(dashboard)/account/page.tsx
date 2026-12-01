import type { Metadata } from "next";
import { getAdmin } from "@/lib/auth";
import { changePasswordAction } from "@/app/actions/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, KeyValue } from "@/components/ui/card";
import { Badge, RoleBadge } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-dialog";
import { str, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const admin = await getAdmin();
  const forced = admin.mustChangePassword || str(sp, "mustChange") === "1";
  return (
    <>
      <PageHeader eyebrow="Account" title="My account" description="Your console identity and credentials." />
      {forced && (
        <p role="alert" className="mb-4 rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
          You signed in with a temporary password. Set a new password (12+ characters) to continue using the console.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Identity">
          <KeyValue
            items={[
              ["Name", admin.name],
              ["Email", admin.email],
              ["Role", <RoleBadge key="r" role={admin.role} />],
              ["Admin id", <code key="i" className="font-mono text-xs">{admin.id}</code>],
            ]}
          />
          <p className="mt-4 mb-2 text-xs tracking-wider text-muted uppercase">Permissions</p>
          <div className="flex flex-wrap gap-1.5">
            {admin.permissions.map((p) => (
              <Badge key={p} tone="emerald">
                {p}
              </Badge>
            ))}
          </div>
        </Card>
        <Card title="Change password" subtitle="12–128 characters. You stay signed in on this device.">
          <ActionForm
            action={changePasswordAction}
            submitLabel="Update password"
            fields={[
              { name: "currentPassword", label: "Current password", type: "password", required: true, wide: true },
              { name: "newPassword", label: "New password", type: "password", required: true, minLength: 12 },
              { name: "confirmPassword", label: "Confirm new password", type: "password", required: true, minLength: 12 },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
