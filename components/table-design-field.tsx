"use client";

import { useId, useState } from "react";
import type { TableDesignView } from "@/lib/admin.contracts";
import { cn } from "@/lib/cn";

/**
 * Table designer for a table template: preset palette, table shape, felt and
 * rail colours and trim metal, with a live preview drawn the same way the app
 * draws it. Submits as one hidden `design` field (JSON, empty = automatic).
 */

type Shape = NonNullable<TableDesignView["shape"]>;
type Preset = NonNullable<TableDesignView["preset"]>;
type Trim = NonNullable<TableDesignView["trim"]>;

/** Same values as the app's TABLE_STYLES (zyng/src/game/presentation/tableStyles.ts). */
const PRESETS: Record<Preset, { label: string; shape: Shape; felt: string; rail: string; trim: Trim }> = {
  emerald: { label: "Emerald", shape: "oval", felt: "#1E9C76", rail: "#3B1F12", trim: "gold" },
  midnight: { label: "Midnight", shape: "octagon", felt: "#26357A", rail: "#15161F", trim: "silver" },
  gold: { label: "Gold", shape: "stadium", felt: "#C9962F", rail: "#16100A", trim: "gold" },
  ruby: { label: "Ruby", shape: "hexagon", felt: "#BE2C42", rail: "#2C120B", trim: "gold" },
  sapphire: { label: "Sapphire", shape: "roundedRect", felt: "#2B6CC4", rail: "#101A2C", trim: "silver" },
  teal: { label: "Teal", shape: "stadium", felt: "#26B5A2", rail: "#22160F", trim: "rose" },
  royal: { label: "Royal", shape: "octagon", felt: "#7E45C2", rail: "#220F18", trim: "gold" },
  onyx: { label: "Onyx", shape: "roundedRect", felt: "#2C2C33", rail: "#21190C", trim: "gold" },
};

const SHAPES: { id: Shape; label: string }[] = [
  { id: "oval", label: "Oval" },
  { id: "stadium", label: "Stadium" },
  { id: "octagon", label: "Octagon" },
  { id: "hexagon", label: "Hexagon" },
  { id: "roundedRect", label: "Rounded" },
];

const TRIMS: { id: Trim; label: string; stops: string[] }[] = [
  { id: "gold", label: "Gold", stops: ["#FFF3C8", "#E8C171", "#A87A2C"] },
  { id: "silver", label: "Silver", stops: ["#FFFFFF", "#D9DEE6", "#8E97A6"] },
  { id: "rose", label: "Rose gold", stops: ["#FFE3D6", "#E7A98F", "#9C5A44"] },
];

function shade(hex: string, t: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const target = t > 0 ? 255 : 0;
  const k = Math.abs(t);
  return `#${rgb.map((v) => Math.round(v + (target - v) * k).toString(16).padStart(2, "0")).join("")}`;
}

/** SVG path for a shape inside a box centred on (cx, cy) with half-sizes rx × ry. */
function shapePath(shape: Shape, cx: number, cy: number, rx: number, ry: number): string {
  if (shape === "oval") return `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
  if (shape === "stadium" || shape === "roundedRect") {
    const r = shape === "stadium" ? Math.min(rx, ry) : Math.min(rx, ry) * 0.38;
    const x = cx - rx, y = cy - ry, w = rx * 2, h = ry * 2;
    return `M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  }
  let pts: [number, number][];
  if (shape === "octagon") {
    const c = Math.min(rx, ry) * 0.42;
    pts = [
      [cx - rx + c, cy - ry], [cx + rx - c, cy - ry], [cx + rx, cy - ry + c], [cx + rx, cy + ry - c],
      [cx + rx - c, cy + ry], [cx - rx + c, cy + ry], [cx - rx, cy + ry - c], [cx - rx, cy - ry + c],
    ];
  } else {
    const k = rx * 0.5;
    pts = [[cx - rx, cy], [cx - k, cy - ry], [cx + k, cy - ry], [cx + rx, cy], [cx + k, cy + ry], [cx - k, cy + ry]];
  }
  return `M ${pts.map((p) => p.join(" ")).join(" L ")} Z`;
}

export function TablePreview({ shape, felt, rail, trim, seats = 6, width = 320 }: { shape: Shape; felt: string; rail: string; trim: Trim; seats?: number; width?: number }) {
  const h = Math.round(width * 0.62);
  const cx = width / 2, cy = h / 2;
  const rx = width / 2 - 22, ry = h / 2 - 20;
  const railW = 12;
  const trimStops = TRIMS.find((t) => t.id === trim)?.stops ?? TRIMS[0].stops;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seatPts = Array.from({ length: seats }, (_, i) => {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / seats;
    return [cx + (rx + 6) * Math.cos(a), cy + (ry + 6) * Math.sin(a)];
  });
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={`${shape} table preview`} className="max-w-full">
      <defs>
        <radialGradient id={`felt-${id}`} cx="50%" cy="45%" r="65%">
          <stop offset="0" stopColor={shade(felt, 0.28)} />
          <stop offset="0.35" stopColor={felt} />
          <stop offset="0.72" stopColor={shade(felt, -0.3)} />
          <stop offset="1" stopColor={shade(felt, -0.65)} />
        </radialGradient>
        <linearGradient id={`rail-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(rail, 0.12)} />
          <stop offset="0.5" stopColor={rail} />
          <stop offset="1" stopColor={shade(rail, -0.6)} />
        </linearGradient>
        <linearGradient id={`trim-${id}`} x1="0" y1="0" x2="1" y2="1">
          {[...trimStops, trimStops[1], trimStops[0]].map((c, i, a) => (
            <stop key={i} offset={i / (a.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <ellipse cx={cx} cy={cy + 6} rx={rx + 10} ry={ry + 10} fill={felt} opacity={0.18} />
      <path d={shapePath(shape, cx, cy, rx, ry)} fill={`url(#rail-${id})`} />
      <path d={shapePath(shape, cx, cy, rx - railW, ry - railW)} fill={`url(#felt-${id})`} stroke={`url(#trim-${id})`} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={shapePath(shape, cx, cy, (rx - railW) * 0.78, (ry - railW) * 0.7)} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1} strokeLinejoin="round" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" letterSpacing="4" fill="rgba(255,255,255,0.28)" fontFamily="Georgia, serif">
        POKERVERSE
      </text>
      {seatPts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={11} fill="rgba(7,11,11,0.75)" stroke="rgba(244,235,216,0.45)" strokeDasharray="3 3" />
      ))}
    </svg>
  );
}

export function TableDesignField({ name = "design", defaultValue, seats = 6 }: { name?: string; defaultValue?: TableDesignView | null; seats?: number }) {
  const [auto, setAuto] = useState(!defaultValue);
  const [preset, setPreset] = useState<Preset>(defaultValue?.preset ?? "emerald");
  const base = PRESETS[preset];
  const [shape, setShape] = useState<Shape | null>(defaultValue?.shape ?? null);
  const [felt, setFelt] = useState<string | null>(defaultValue?.feltColor ?? null);
  const [rail, setRail] = useState<string | null>(defaultValue?.railColor ?? null);
  const [trim, setTrim] = useState<Trim | null>(defaultValue?.trim ?? null);

  const value: TableDesignView | null = auto
    ? null
    : { preset, ...(shape ? { shape } : {}), ...(felt ? { feltColor: felt.toUpperCase() } : {}), ...(rail ? { railColor: rail.toUpperCase() } : {}), ...(trim ? { trim } : {}) };

  const pickPreset = (p: Preset) => {
    setPreset(p);
    setShape(null);
    setFelt(null);
    setRail(null);
    setTrim(null);
  };

  return (
    <div className="sm:col-span-2">
      <input type="hidden" name={name} value={value ? JSON.stringify(value) : ""} />
      <div className="mb-2 flex items-center justify-between">
        <span className="label mb-0">Table design</span>
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" className="size-4 accent-[#d7b46a]" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Automatic (from the table name)
        </label>
      </div>
      {auto ? (
        <p className="rounded-md border border-line p-3 text-xs text-subtle">
          The app picks a look from the name (e.g. “Midnight…” → dark-blue octagon, “Gold…” → gold stadium). Untick to design it yourself.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 rounded-md border border-line p-3 lg:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs text-muted">Start from a style</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PRESETS) as Preset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => pickPreset(p)}
                    aria-pressed={preset === p}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                      preset === p ? "border-gold bg-gold/15 text-gold" : "border-line-strong text-ivory hover:border-gold/50",
                    )}
                  >
                    <span className="size-3 rounded-full border border-white/30" style={{ background: PRESETS[p].felt }} />
                    {PRESETS[p].label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs text-muted">Shape</p>
              <div className="flex flex-wrap gap-1.5">
                {SHAPES.map((s) => {
                  const active = (shape ?? base.shape) === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setShape(s.id === base.shape ? null : s.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                        active ? "border-gold bg-gold/15 text-gold" : "border-line-strong text-ivory hover:border-gold/50",
                      )}
                    >
                      <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden>
                        <path d={shapePath(s.id, 11, 7, 10, 6)} fill="currentColor" opacity={0.85} />
                      </svg>
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <ColorInput label="Felt colour" value={felt ?? base.felt} custom={!!felt} onChange={setFelt} onReset={() => setFelt(null)} />
              <ColorInput label="Rail colour" value={rail ?? base.rail} custom={!!rail} onChange={setRail} onReset={() => setRail(null)} />
              <div>
                <p className="mb-1.5 text-xs text-muted">Trim</p>
                <select className="input py-1.5" value={trim ?? base.trim} onChange={(e) => setTrim(e.target.value === base.trim ? null : (e.target.value as Trim))}>
                  {TRIMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 rounded-md bg-ink p-2">
            <TablePreview shape={shape ?? base.shape} felt={felt ?? base.felt} rail={rail ?? base.rail} trim={trim ?? base.trim} seats={seats} width={300} />
            <p className="text-[11px] text-subtle">Live preview · how it looks in the app</p>
          </div>
        </div>
      )}
    </div>
  );
}

function ColorInput({ label, value, custom, onChange, onReset }: { label: string; value: string; custom: boolean; onChange(v: string): void; onReset(): void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted">{label}</p>
      <div className="flex items-center gap-2">
        <input type="color" value={value.toLowerCase()} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-8 w-10 cursor-pointer rounded border border-line-strong bg-ink" />
        <span className="font-mono text-xs text-ivory">{value.toUpperCase()}</span>
        {custom && (
          <button type="button" onClick={onReset} className="text-[11px] text-gold hover:underline">
            reset
          </button>
        )}
      </div>
    </div>
  );
}
