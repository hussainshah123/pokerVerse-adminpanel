import type { ReactNode } from "react";
import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { PlatformSettings, RuntimeSettingsView, SettingsVersion } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card, KeyValue } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { AndroidIcon, AppleIcon, Badge } from "@/components/ui/badge";
import { ActionDialog, ActionForm } from "@/components/ui/action-dialog";
import { dateTime, toInputDateTime } from "@/lib/format";
import { addFlag, rollbackSettings, setFlag, setMaintenance, updatePlatform } from "./actions";

export const metadata: Metadata = { title: "System settings" };

export default async function SettingsPage() {
  const [admin, res, history] = await Promise.all([
    getAdmin(),
    tryApi<RuntimeSettingsView>(`${ADMIN_API}/settings`),
    tryApi<{ items: SettingsVersion[] }>(`${ADMIN_API}/settings/history`),
  ]);
  if (!res.ok) {
    return (
      <>
        <PageHeader title="System settings" />
        <ErrorState error={res.error} />
      </>
    );
  }
  const s = res.data;
  const manage = can(admin, "settings.manage");
  const m = s.maintenance;

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="System settings"
        description={
          <>
            Runtime overrides (until the next deploy/restart). Version {s.version} · source{" "}
            <Badge tone={s.source === "RUNTIME" ? "gold" : "neutral"}>{s.source}</Badge>
            {s.updatedAt && (
              <span className="ml-2 text-xs">
                last changed {dateTime(s.updatedAt)} by {s.updatedBy}
              </span>
            )}
          </>
        }
      />

      <Card
        className={m.active ? "mb-4 border-coral/50" : "mb-4"}
        title={
          <span className="flex items-center gap-2">
            Maintenance mode
            <Badge tone={m.active ? "coral" : "teal"}>{m.active ? "ACTIVE — players locked out" : "Off"}</Badge>
          </span>
        }
        subtitle={m.active ? `Message: “${m.message}”${m.until ? ` · until ${dateTime(m.until)}` : ""}` : "Blocks gameplay for all players and shows a maintenance message in the app."}
        actions={
          manage ? (
            m.active ? (
              <ActionDialog action={setMaintenance.bind(null, false)} label="End maintenance" title="Turn maintenance mode off" variant="primary" requireReason submitLabel="Turn off" />
            ) : (
              <ActionDialog
                action={setMaintenance.bind(null, true)}
                label="Enable maintenance"
                title="Turn maintenance mode ON"
                description="Every player is blocked from playing until you turn it off (or the end time passes)."
                danger
                requireReason
                confirmPhrase="MAINTENANCE"
                fields={[
                  { name: "message", label: "Message shown to players", type: "textarea", required: true, defaultValue: m.message || "We're upgrading the tables. Back shortly!" },
                  { name: "until", label: "Expected end (UTC)", type: "datetime-local", defaultValue: toInputDateTime(m.until), help: "Optional — shown to players" },
                ]}
              />
            )
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PlatformCard name="android" label="Android" icon={<AndroidIcon />} value={s.platforms.android} manage={manage} />
        <PlatformCard name="ios" label="iOS" icon={<AppleIcon />} value={s.platforms.ios} manage={manage} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card
          title="Feature flags"
          subtitle="Runtime values override env/defaults. “Reset” removes the runtime value."
          actions={
            manage ? (
              <ActionDialog
                action={addFlag}
                label="Add flag"
                title="Add / set a feature flag"
                variant="outline"
                requireReason
                fields={[
                  { name: "key", label: "Key", required: true, placeholder: "tournaments.lateReg", wide: true },
                  { name: "value", label: "Enabled", type: "checkbox", defaultValue: true },
                ]}
              />
            ) : undefined
          }
        >
          {Object.keys(s.featureFlags).length === 0 ? (
            <EmptyState title="No feature flags" />
          ) : (
            <ul className="divide-y divide-line">
              {Object.entries(s.featureFlags)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, on]) => (
                  <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${on ? "bg-teal" : "bg-subtle"}`} aria-hidden />
                      <code className="font-mono text-sm">{key}</code>
                      <Badge tone={on ? "teal" : "neutral"}>{on ? "on" : "off"}</Badge>
                    </span>
                    {manage && (
                      <span className="flex gap-1.5">
                        <ActionDialog
                          action={setFlag.bind(null, key, !on)}
                          label={on ? "Turn off" : "Turn on"}
                          title={`${on ? "Disable" : "Enable"} ${key}`}
                          variant={on ? "outline" : "secondary"}
                          requireReason
                        />
                        <ActionDialog action={setFlag.bind(null, key, null)} label="Reset" title={`Reset ${key} to its default`} variant="ghost" requireReason />
                      </span>
                    )}
                  </li>
                ))}
            </ul>
          )}
        </Card>
        <Card title="Change history" subtitle="Roll back to any earlier version (0 = env defaults)">
          {!history.ok ? (
            <ErrorState error={history.error} />
          ) : (
            <DataTable
              dense
              rows={history.data.items}
              rowKey={(h) => String(h.version)}
              empty="No runtime changes yet"
              columns={[
                { header: "Ver", align: "right", sort: (h) => h.version, cell: (h) => <span className="font-mono">{h.version}</span> },
                { header: "When", sort: (h) => h.at, cell: (h) => <span className="text-xs">{dateTime(h.at)}</span> },
                { header: "By", cell: (h) => <span className="text-xs">{h.by}</span> },
                { header: "Reason", cell: (h) => <span className="text-xs text-muted">{h.reason}</span> },
                {
                  header: "",
                  cell: (h) =>
                    manage && h.version !== s.version ? (
                      <ActionDialog
                        action={rollbackSettings.bind(null, h.version)}
                        label="Roll back"
                        title={`Roll back to version ${h.version}`}
                        description={<pre className="max-h-48 overflow-auto rounded bg-ink p-2 font-mono text-[11px]">{JSON.stringify(h.settings, null, 2)}</pre>}
                        variant="ghost"
                        requireReason
                      />
                    ) : h.version === s.version ? (
                      <Badge tone="teal">current</Badge>
                    ) : null,
                },
              ]}
            />
          )}
          {manage && (
            <div className="mt-3 flex justify-end">
              <ActionDialog action={rollbackSettings.bind(null, 0)} label="Reset all to env defaults" title="Roll back to environment defaults" danger variant="ghost" requireReason />
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function PlatformCard({
  name,
  label,
  icon,
  value,
  manage,
}: {
  name: "android" | "ios";
  label: string;
  icon: ReactNode;
  value: PlatformSettings;
  manage: boolean;
}) {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          {icon} {label} app
        </span>
      }
      subtitle="Players below the minimum are forced to update; below latest see a soft prompt."
    >
      {manage ? (
        <ActionForm
          action={updatePlatform.bind(null, name)}
          requireReason
          submitLabel={`Save ${label}`}
          fields={[
            { name: "minSupportedVersion", label: "Minimum supported", required: true, defaultValue: value.minSupportedVersion, placeholder: "1.0.0" },
            { name: "latestVersion", label: "Latest", required: true, defaultValue: value.latestVersion, placeholder: "1.2.0" },
            { name: "storeUrl", label: "Store URL", type: "url", required: true, defaultValue: value.storeUrl, wide: true },
          ]}
        />
      ) : (
        <KeyValue
          items={[
            ["Minimum supported", value.minSupportedVersion],
            ["Latest", value.latestVersion],
            ["Store URL", value.storeUrl],
          ]}
        />
      )}
    </Card>
  );
}
