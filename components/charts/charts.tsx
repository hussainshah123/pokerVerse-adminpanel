/**
 * Dependency-free SVG charts. Server-rendered; hover tooltips use native
 * <title> elements. Every chart carries an accessible label + data table
 * fallback via aria.
 */
import { compact, num, shortDay } from "@/lib/format";
import { EmptyState } from "@/components/ui/states";

export const PALETTE = ["#d7b46a", "#39d5c2", "#7fd8b5", "#8fb1f5", "#d76b66", "#9b8cf0", "#e5a54b", "#f4ebd8"];

export type Series = { name: string; color?: string; values: number[] };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function Legend({ items }: { items: Array<{ name: string; color: string; value?: string }> }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((it) => (
        <li key={it.name} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: it.color }} aria-hidden />
          {it.name}
          {it.value && <span className="font-mono text-ivory">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------------- line */

export function LineChart({
  labels,
  series,
  height = 220,
  label,
  area = true,
  format = compact,
}: {
  labels: string[];
  series: Series[];
  height?: number;
  label: string;
  area?: boolean;
  format?: (n: number) => string;
}) {
  if (!labels.length || !series.length) return <EmptyState title="No data for this period" />;
  const W = 640;
  const H = height;
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const x = (i: number) => pad.l + (labels.length === 1 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const step = Math.max(1, Math.ceil(labels.length / 7));

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#1f2e2b" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#6f7a75">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % step === 0 || i === labels.length - 1 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#6f7a75">
              {shortDay(l)}
            </text>
          ) : null,
        )}
        {series.map((s, si) => {
          const color = s.color ?? PALETTE[si % PALETTE.length];
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
          const gid = `lg-${si}-${label.replace(/\W/g, "")}`;
          return (
            <g key={s.name}>
              {area && si === 0 && (
                <>
                  <defs>
                    <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                      <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <polygon points={`${x(0)},${y(0)} ${pts} ${x(s.values.length - 1)},${y(0)}`} fill={`url(#${gid})`} />
                </>
              )}
              <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {s.values.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={labels.length > 20 ? 1.5 : 3} fill="#0b1010" stroke={color} strokeWidth="1.5">
                  <title>{`${s.name} · ${shortDay(labels[i])}: ${num(v)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ name: s.name, color: s.color ?? PALETTE[i % PALETTE.length] }))} />}
    </figure>
  );
}

/* ---------------------------------------------------------------- bars */

export function BarChart({
  labels,
  series,
  height = 220,
  label,
  stacked = true,
  format = compact,
  dayLabels = false,
}: {
  labels: string[];
  series: Series[];
  height?: number;
  label: string;
  stacked?: boolean;
  format?: (n: number) => string;
  dayLabels?: boolean;
}) {
  if (!labels.length || !series.length) return <EmptyState title="No data for this period" />;
  const W = 640;
  const H = height;
  const pad = { l: 44, r: 8, t: 10, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const max = niceMax(Math.max(1, ...(stacked ? totals : series.flatMap((s) => s.values))));
  const band = iw / labels.length;
  const bw = Math.max(2, band * 0.68);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const step = Math.max(1, Math.ceil(labels.length / 8));

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#1f2e2b" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#6f7a75">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) => {
          const x0 = pad.l + i * band + (band - bw) / 2;
          let acc = 0;
          return (
            <g key={i}>
              {series.map((s, si) => {
                const v = s.values[i] ?? 0;
                const color = s.color ?? PALETTE[si % PALETTE.length];
                if (stacked) {
                  const top = y(acc + v);
                  const h = y(acc) - top;
                  acc += v;
                  return (
                    <rect key={s.name} x={x0} y={top} width={bw} height={Math.max(0, h)} fill={color} rx={1}>
                      <title>{`${s.name} · ${dayLabels ? shortDay(l) : l}: ${num(v)}`}</title>
                    </rect>
                  );
                }
                const w = bw / series.length;
                return (
                  <rect key={s.name} x={x0 + si * w} y={y(v)} width={Math.max(1, w - 1)} height={Math.max(0, y(0) - y(v))} fill={color} rx={1}>
                    <title>{`${s.name} · ${dayLabels ? shortDay(l) : l}: ${num(v)}`}</title>
                  </rect>
                );
              })}
              {(i % step === 0 || i === labels.length - 1) && (
                <text x={x0 + bw / 2} y={H - 9} textAnchor="middle" fontSize="10" fill="#6f7a75">
                  {dayLabels ? shortDay(l) : l.length > 10 ? `${l.slice(0, 9)}…` : l}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && <Legend items={series.map((s, i) => ({ name: s.name, color: s.color ?? PALETTE[i % PALETTE.length] }))} />}
    </figure>
  );
}

/* --------------------------------------------------------------- donut */

export function Donut({
  data,
  label,
  centerLabel,
  size = 168,
}: {
  data: Array<{ name: string; value: number; color?: string }>;
  label: string;
  centerLabel?: string;
  size?: number;
}) {
  const total = data.reduce((a, d) => a + Math.max(0, d.value), 0);
  if (!total) return <EmptyState title="No data yet" />;
  const r = 42;
  const c = 2 * Math.PI * r;
  const lens = data.map((d) => (Math.max(0, d.value) / total) * c);
  const offsets = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <figure className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className="shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#132120" strokeWidth="12" />
        {data.map((d, i) => {
          const frac = Math.max(0, d.value) / total;
          const len = lens[i];
          return (
            <circle
              key={d.name}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={d.color ?? PALETTE[i % PALETTE.length]}
              strokeWidth="12"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offsets[i]}
            >
              <title>{`${d.name}: ${num(d.value)} (${(frac * 100).toFixed(1)}%)`}</title>
            </circle>
          );
        })}
        <g className="rotate-90" style={{ transformOrigin: "50px 50px" }}>
          <text x="50" y="49" textAnchor="middle" fontSize="13" fontWeight="600" fill="#f4ebd8" fontFamily="var(--font-mono)">
            {compact(total)}
          </text>
          <text x="50" y="61" textAnchor="middle" fontSize="6.5" fill="#a39f92">
            {centerLabel ?? "total"}
          </text>
        </g>
      </svg>
      <ul className="min-w-[140px] flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-muted">
              <span className="size-2.5 rounded-sm" style={{ background: d.color ?? PALETTE[i % PALETTE.length] }} aria-hidden />
              {d.name}
            </span>
            <span className="font-mono text-ivory tabular-nums">
              {num(d.value)} <span className="text-xs text-subtle">{((Math.max(0, d.value) / total) * 100).toFixed(0)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/* ---------------------------------------------------------- horizontal */

export function HBars({
  data,
  label,
  format = num,
  showPctOfFirst = false,
}: {
  data: Array<{ name: string; value: number; color?: string; hint?: string }>;
  label: string;
  format?: (n: number) => string;
  showPctOfFirst?: boolean;
}) {
  if (!data.length) return <EmptyState title="No data yet" />;
  const max = Math.max(1, ...data.map((d) => d.value));
  const first = data[0]?.value || 1;
  return (
    <ul className="space-y-2.5" aria-label={label}>
      {data.map((d, i) => (
        <li key={d.name}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="text-muted">{d.name}</span>
            <span className="font-mono text-ivory">
              {format(d.value)}
              {showPctOfFirst && i > 0 && <span className="ml-1.5 text-subtle">{((d.value / first) * 100).toFixed(1)}%</span>}
              {d.hint && <span className="ml-1.5 text-subtle">{d.hint}</span>}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-panel-2">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? PALETTE[i % PALETTE.length] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------- heatmap */

export function CohortHeatmap({
  rows,
  columns,
  label,
}: {
  /** rows: cohort label, size and retention ratios (0..1 or 0..100) per column; null = not yet observable */
  rows: Array<{ cohort: string; size: number; values: Array<number | null> }>;
  columns: string[];
  label: string;
}) {
  if (!rows.length) return <EmptyState title="No cohorts yet" />;
  const norm = (v: number) => (v > 1 ? v / 100 : v);
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[560px] border-separate border-spacing-[3px] text-xs" aria-label={label}>
        <thead>
          <tr>
            <th scope="col" className="px-2 py-1 text-left font-medium text-muted">Cohort</th>
            <th scope="col" className="px-2 py-1 text-right font-medium text-muted">Users</th>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-2 py-1 text-center font-medium text-muted">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.cohort}>
              <th scope="row" className="px-2 py-1 text-left font-mono font-normal whitespace-nowrap text-ivory">
                {shortDay(r.cohort)}
              </th>
              <td className="px-2 py-1 text-right font-mono text-muted">{num(r.size)}</td>
              {columns.map((c, i) => {
                const v = r.values[i];
                if (v === null || v === undefined) return <td key={c} className="rounded bg-panel-2/40 px-2 py-1.5 text-center text-subtle">·</td>;
                const p = norm(v);
                return (
                  <td
                    key={c}
                    className="rounded px-2 py-1.5 text-center font-mono"
                    style={{
                      background: `color-mix(in oklab, #39d5c2 ${Math.round(Math.min(1, p * 1.6) * 85)}%, #0f1716)`,
                      color: p > 0.35 ? "#071311" : "#f4ebd8",
                    }}
                    title={`${r.cohort} ${c}: ${(p * 100).toFixed(1)}%`}
                  >
                    {(p * 100).toFixed(0)}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Sparkline({ values, color = "#d7b46a", label }: { values: number[]; color?: string; label: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const W = 100;
  const H = 28;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-7 w-24" role="img" aria-label={label} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
