import type { TableDesignView } from "@/lib/admin.contracts";

const PRESET_FELT: Record<string, string> = {
  emerald: "#1E9C76",
  midnight: "#26357A",
  gold: "#C9962F",
  ruby: "#BE2C42",
  sapphire: "#2B6CC4",
  teal: "#26B5A2",
  royal: "#7E45C2",
  onyx: "#2C2C33",
};

/** Compact "colour dot + shape · preset" label for template lists. */
export function DesignSwatch({ design }: { design: TableDesignView }) {
  const felt = design.feltColor ?? (design.preset ? PRESET_FELT[design.preset] : "#1E9C76");
  const bits = [design.preset, design.shape === "roundedRect" ? "rounded" : design.shape, design.trim && `${design.trim} trim`].filter(Boolean);
  return (
    <span className="inline-flex items-center gap-2 text-xs text-ivory">
      <span className="size-4 rounded-full border border-white/30" style={{ background: felt, boxShadow: design.railColor ? `0 0 0 2px ${design.railColor}` : undefined }} />
      <span className="capitalize">{bits.join(" · ") || "custom"}</span>
    </span>
  );
}
