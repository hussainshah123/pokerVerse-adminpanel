import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { TableTemplateView } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { ActionDialog, type FieldDef } from "@/components/ui/action-dialog";
import { chips, date, num } from "@/lib/format";
import { DesignSwatch } from "@/components/design-swatch";
import { createTemplate, openFromTemplate, setTemplateEnabled, updateTemplate } from "./actions";

export const metadata: Metadata = { title: "Table configuration" };

function templateFields(t?: TableTemplateView): FieldDef[] {
  return [
    { name: "name", label: "Name", required: true, minLength: 3, defaultValue: t?.name, placeholder: "e.g. High Rollers 5K/10K", wide: true },
    {
      name: "maxSeats",
      label: "Seats",
      type: "select",
      required: true,
      defaultValue: t?.maxSeats ?? 6,
      options: [
        { value: "2", label: "Heads-up (2)" },
        { value: "6", label: "6-max" },
        { value: "9", label: "Full ring (9)" },
      ],
    },
    { name: "turnSeconds", label: "Turn timer (s)", type: "number", min: 5, max: 120, defaultValue: t?.turnSeconds ?? undefined, help: "Blank = server default" },
    { name: "smallBlind", label: "Small blind", type: "number", required: true, min: 1, defaultValue: t?.smallBlind },
    { name: "bigBlind", label: "Big blind", type: "number", required: true, min: 2, defaultValue: t?.bigBlind, help: "Must be 2 × small blind" },
    { name: "minBuyIn", label: "Min buy-in", type: "number", required: true, min: 1, defaultValue: t?.minBuyIn, help: "≥ 20 big blinds" },
    { name: "maxBuyIn", label: "Max buy-in", type: "number", required: true, min: 1, defaultValue: t?.maxBuyIn },
    { name: "enabled", label: "Enabled", type: "checkbox", defaultValue: t?.enabled ?? true },
    { name: "seeded", label: "Keep one table open in the lobby", type: "checkbox", defaultValue: t?.seeded ?? !t, help: t ? undefined : "opens it right away" },
    { name: "design", label: "Table design", type: "tableDesign", defaultValue: t?.design ? JSON.stringify(t.design) : "" },
    { name: "reason", label: "Change note (audit log)", type: "text", wide: true },
  ];
}

export default async function TablesConfigPage() {
  const [admin, res] = await Promise.all([getAdmin(), tryApi<{ items: TableTemplateView[] }>(`${ADMIN_API}/table-templates`)]);
  const manage = can(admin, "tables.manage");
  return (
    <>
      <PageHeader
        eyebrow="Game"
        title="Table & stake configuration"
        description="Create cash tables with your own stakes and design (shape, felt, rail, trim). Changes apply to tables opened afterwards; running tables keep theirs."
        actions={
          manage ? (
            <ActionDialog action={createTemplate} label="New table" title="Create a table" variant="primary" size="md" wide fields={templateFields()} submitLabel="Create table" />
          ) : undefined
        }
      />
      <Card>
        {!res.ok ? (
          <ErrorState error={res.error} />
        ) : (
          <DataTable
            caption="Table templates"
            rows={res.data.items}
            rowKey={(r) => r.templateId}
            empty="No templates configured"
            columns={[
              {
                header: "Template",
                sort: (r) => r.name,
                cell: (r) => (
                  <div>
                    <p className="font-medium text-ivory">{r.name}</p>
                    <p className="font-mono text-[11px] text-subtle">{r.templateId}</p>
                  </div>
                ),
              },
              {
                header: "Design",
                cell: (r) => (r.design ? <DesignSwatch design={r.design} /> : <span className="text-xs text-subtle">Automatic</span>),
              },
              { header: "Seats", align: "right", sort: (r) => r.maxSeats, cell: (r) => r.maxSeats },
              { header: "Blinds", sort: (r) => r.bigBlind, cell: (r) => <span className="font-mono text-gold">{chips(r.smallBlind)}/{chips(r.bigBlind)}</span> },
              { header: "Buy-in", sort: (r) => r.minBuyIn, cell: (r) => <span className="font-mono text-xs">{chips(r.minBuyIn)} – {chips(r.maxBuyIn)}</span> },
              { header: "Timer", align: "right", sort: (r) => r.turnSeconds ?? 0, cell: (r) => (r.turnSeconds ? `${r.turnSeconds}s` : "default") },
              {
                header: "State",
                sort: (r) => (r.enabled ? 1 : 0),
                cell: (r) => (
                  <div className="flex gap-1">
                    <Badge tone={r.enabled ? "teal" : "neutral"}>{r.enabled ? "Enabled" : "Disabled"}</Badge>
                    {r.seeded && <Badge tone="gold">Seeded</Badge>}
                  </div>
                ),
              },
              { header: "Open tables", align: "right", sort: (r) => r.openTables, cell: (r) => num(r.openTables) },
              { header: "Updated", sort: (r) => r.updatedAt, cell: (r) => <span className="text-xs">{date(r.updatedAt)}</span> },
              {
                header: "",
                cell: (r) =>
                  manage ? (
                    <div className="flex justify-end gap-1.5">
                      <ActionDialog action={updateTemplate.bind(null, r.templateId)} label="Edit" title={`Edit ${r.name}`} variant="outline" wide fields={templateFields(r)} submitLabel="Save" />
                      {r.enabled && (
                        <ActionDialog action={openFromTemplate.bind(null, r.templateId)} label="Open table" title={`Open a new “${r.name}” table`} description="Opens one more lobby table with this configuration." submitLabel="Open" />
                      )}
                      <ActionDialog
                        action={setTemplateEnabled.bind(null, r.templateId, !r.enabled)}
                        label={r.enabled ? "Disable" : "Enable"}
                        title={r.enabled ? `Disable ${r.name}` : `Enable ${r.name}`}
                        description={r.enabled ? "No new tables will open from it. Running tables are not affected." : undefined}
                        variant={r.enabled ? "ghost" : "secondary"}
                        danger={r.enabled}
                        fields={[{ name: "reason", label: "Reason (audit log)", type: "text" }]}
                      />
                    </div>
                  ) : null,
              },
            ]}
          />
        )}
      </Card>
    </>
  );
}
