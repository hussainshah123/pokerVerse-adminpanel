import type { PlatformMethodMatrix } from "@/lib/admin.contracts";
import { BarChart, Donut } from "@/components/charts/charts";
import { METHOD_META, PLATFORM_META, PlatformBadge, SignupMethodBadge } from "@/components/ui/badge";
import { byMethod, byPlatform, cell, METHODS, PLATFORMS } from "@/lib/matrix";
import { num } from "@/lib/format";

export function PlatformDonut({ matrix, label }: { matrix: PlatformMethodMatrix | undefined; label: string }) {
  const totals = byPlatform(matrix);
  return (
    <Donut
      label={label}
      centerLabel="signups"
      data={PLATFORMS.filter((p) => p !== "UNKNOWN" || totals[p] > 0).map((p) => ({
        name: PLATFORM_META[p].label,
        value: totals[p],
        color: PLATFORM_META[p].color,
      }))}
    />
  );
}

export function MethodDonut({ matrix, label }: { matrix: PlatformMethodMatrix | undefined; label: string }) {
  const totals = byMethod(matrix);
  return (
    <Donut
      label={label}
      centerLabel="signups"
      data={METHODS.map((m) => ({ name: METHOD_META[m].label, value: totals[m], color: METHOD_META[m].color }))}
    />
  );
}

/** Platform (x) × method (stack) bars. */
export function PlatformMethodBars({ matrix, label }: { matrix: PlatformMethodMatrix | undefined; label: string }) {
  const platforms = PLATFORMS.filter((p) => p !== "UNKNOWN" || byPlatform(matrix)[p] > 0);
  return (
    <BarChart
      label={label}
      height={200}
      labels={platforms.map((p) => PLATFORM_META[p].label)}
      series={METHODS.map((m) => ({
        name: METHOD_META[m].label,
        color: METHOD_META[m].color,
        values: platforms.map((p) => cell(matrix, p, m)),
      }))}
    />
  );
}

export function MatrixTable({ matrix }: { matrix: PlatformMethodMatrix | undefined }) {
  const pTot = byPlatform(matrix);
  const mTot = byMethod(matrix);
  const grand = Object.values(pTot).reduce((a, b) => a + b, 0);
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[460px] text-sm">
        <caption className="sr-only">Signups by platform and sign-up method</caption>
        <thead>
          <tr className="text-[11px] tracking-wider text-muted uppercase">
            <th scope="col" className="py-2 text-left font-medium">Platform</th>
            {METHODS.map((m) => (
              <th key={m} scope="col" className="py-2 text-right font-medium">
                <SignupMethodBadge method={m} />
              </th>
            ))}
            <th scope="col" className="py-2 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {PLATFORMS.map((p) => (
            <tr key={p} className="border-t border-line/70">
              <th scope="row" className="py-2 text-left font-normal">
                <PlatformBadge platform={p} />
              </th>
              {METHODS.map((m) => (
                <td key={m} className="py-2 text-right font-mono tabular-nums">
                  {num(cell(matrix, p, m))}
                </td>
              ))}
              <td className="py-2 text-right font-mono font-semibold text-gold tabular-nums">{num(pTot[p])}</td>
            </tr>
          ))}
          <tr className="border-t border-line-strong">
            <th scope="row" className="py-2 text-left text-xs font-medium text-muted uppercase">Total</th>
            {METHODS.map((m) => (
              <td key={m} className="py-2 text-right font-mono text-gold tabular-nums">
                {num(mTot[m])}
              </td>
            ))}
            <td className="py-2 text-right font-mono font-semibold text-ivory tabular-nums">{num(grand)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
