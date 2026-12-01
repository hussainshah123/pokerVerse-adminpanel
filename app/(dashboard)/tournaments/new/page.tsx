import type { Metadata } from "next";
import { tryApi } from "@/lib/api";
import { ADMIN_API, can, getAdmin } from "@/lib/auth";
import type { BlindStructurePreset } from "@/lib/admin.contracts";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";
import { ActionForm } from "@/components/ui/action-dialog";
import { chips } from "@/lib/format";
import { createTournament } from "../actions";

export const metadata: Metadata = { title: "Schedule tournament" };

export default async function NewTournamentPage() {
  const [admin, presets] = await Promise.all([getAdmin(), tryApi<{ structures: BlindStructurePreset[] }>(`${ADMIN_API}/tournaments/presets`)]);
  if (!can(admin, "tournaments.manage")) {
    return (
      <>
        <PageHeader title="Schedule tournament" back={{ href: "/tournaments", label: "Tournaments" }} />
        <ErrorState error={{ status: 403, message: "Your role lacks tournaments.manage" }} />
      </>
    );
  }
  return (
    <>
      <PageHeader
        back={{ href: "/tournaments", label: "Tournaments" }}
        eyebrow="Game"
        title="Schedule a tournament"
        description="Scheduled MTT. Every player gets a notification and it appears on the app's Home. Registration opens automatically before the start; cancelling refunds every entry."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Details" className="xl:col-span-2">
          <ActionForm
            action={createTournament}
            submitLabel="Schedule"
            fields={[
              { name: "name", label: "Name", required: true, minLength: 3, placeholder: "Sunday Million", wide: true },
              { name: "startsAt", label: "Starts at (UTC)", type: "datetime-local", required: true, help: "≥ 5 minutes and ≤ 30 days from now" },
              {
                name: "structure",
                label: "Blind structure",
                type: "select",
                required: true,
                defaultValue: "STANDARD",
                options: [
                  { value: "TURBO", label: "Turbo" },
                  { value: "STANDARD", label: "Standard" },
                  { value: "DEEP", label: "Deep" },
                ],
              },
              { name: "buyIn", label: "Buy-in (chips)", type: "number", required: true, min: 0, max: 10_000_000, defaultValue: 1000 },
              { name: "startingStack", label: "Starting stack", type: "number", required: true, min: 500, max: 1_000_000, defaultValue: 10000 },
              { name: "minPlayers", label: "Min players", type: "number", required: true, min: 2, max: 540, defaultValue: 2 },
              { name: "maxPlayers", label: "Max players", type: "number", required: true, min: 2, max: 540, defaultValue: 90 },
              { name: "guarantee", label: "Guarantee (chips)", type: "number", min: 0, max: 100_000_000, defaultValue: 0 },
              {
                name: "tableSize",
                label: "Table size",
                type: "select",
                required: true,
                defaultValue: "9",
                options: [
                  { value: "9", label: "9-handed" },
                  { value: "6", label: "6-max" },
                ],
              },
              { name: "lateRegLevels", label: "Late registration (levels)", type: "number", min: 0, max: 20 },
              { name: "registrationOpensMinutes", label: "Registration opens (min before)", type: "number", min: 5, max: 1440, defaultValue: 60 },
              { name: "reEntry", label: "Allow re-entry", type: "checkbox" },
              {
                name: "notifyPlayers",
                label: "Notify all players",
                type: "checkbox",
                defaultValue: true,
                help: "push notification + inbox; it also shows on the app's Home",
                wide: true,
              },
              {
                name: "announcement",
                label: "Notification message (optional)",
                type: "textarea",
                rows: 2,
                placeholder: "Default: buy-in, prize pool and start time — e.g. “Free Sunday cup, 50K prize pool. Join now!”",
                wide: true,
              },
            ]}
          />
        </Card>
        <Card title="Blind presets">
          {!presets.ok ? (
            <ErrorState error={presets.error} />
          ) : (
            <div className="space-y-4">
              {presets.data.structures.map((s) => (
                <details key={s.preset} className="group rounded-md border border-line p-3" open={s.preset === "STANDARD"}>
                  <summary className="cursor-pointer text-sm font-medium text-gold">
                    {s.preset} · {s.levels.length} levels
                  </summary>
                  <table className="mt-2 w-full text-xs">
                    <thead>
                      <tr className="text-muted">
                        <th className="text-left font-normal">Lvl</th>
                        <th className="text-right font-normal">Blinds</th>
                        <th className="text-right font-normal">Ante</th>
                        <th className="text-right font-normal">Min</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.levels.slice(0, 15).map((l) => (
                        <tr key={l.level} className={l.isBreak ? "text-subtle" : ""}>
                          <td>{l.isBreak ? "Break" : l.level}</td>
                          <td className="text-right font-mono">{l.isBreak ? "—" : `${chips(l.smallBlind)}/${chips(l.bigBlind)}`}</td>
                          <td className="text-right font-mono">{chips(l.ante)}</td>
                          <td className="text-right font-mono">{l.minutes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
