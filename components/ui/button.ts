import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-gold text-ink hover:bg-gold-soft shadow-[0_0_0_1px_rgb(215_180_106/0.4)]",
  secondary: "bg-emerald-royal/70 text-ivory hover:bg-emerald-royal border border-emerald-royal",
  outline: "border border-line-strong text-ivory hover:border-gold/60 hover:text-gold-soft",
  ghost: "text-muted hover:bg-panel-2 hover:text-ivory",
  danger: "bg-coral/15 text-coral border border-coral/40 hover:bg-coral/25",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-xs",
  md: "h-9 px-3.5 text-sm",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", extra?: string) {
  return cn(base, variants[variant], sizes[size], extra);
}
