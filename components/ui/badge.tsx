import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { titleCase } from "@/lib/format";

export type Tone = "neutral" | "gold" | "teal" | "coral" | "emerald" | "amber" | "violet" | "blue";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong bg-panel-2 text-muted",
  gold: "border-gold/40 bg-gold/10 text-gold",
  teal: "border-teal/40 bg-teal/10 text-teal",
  coral: "border-coral/40 bg-coral/10 text-coral",
  emerald: "border-emerald-royal bg-emerald-deep/60 text-[#7fd8b5]",
  amber: "border-amber/40 bg-amber/10 text-amber",
  violet: "border-violet/40 bg-violet/10 text-violet",
  blue: "border-[#5b8def]/40 bg-[#5b8def]/10 text-[#8fb1f5]",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  icon,
  title,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ icons */

const iconCls = "size-3 shrink-0";

export function AndroidIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={iconCls} fill="currentColor">
      <path d="M17.6 9.48l1.84-3.18a.38.38 0 10-.66-.38l-1.86 3.22A11.4 11.4 0 0012 8.08c-1.77 0-3.43.38-4.92 1.06L5.22 5.92a.38.38 0 10-.66.38L6.4 9.48A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
    </svg>
  );
}

export function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={iconCls} fill="currentColor">
      <path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.65zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z" />
    </svg>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={iconCls} fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.07-1.07-.15-1.53z" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={iconCls} fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

export function GuestIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={iconCls} fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeDasharray="2 2" />
    </svg>
  );
}

/* ------------------------------------------------ platform & sign-up method */

export const PLATFORM_META: Record<string, { label: string; tone: Tone; color: string }> = {
  ANDROID: { label: "Android", tone: "emerald", color: "#3ddc84" },
  IOS: { label: "iOS", tone: "blue", color: "#8fb1f5" },
  WEB: { label: "Web", tone: "violet", color: "#9b8cf0" },
  UNKNOWN: { label: "Unknown", tone: "neutral", color: "#6f7a75" },
};

export const METHOD_META: Record<string, { label: string; tone: Tone; color: string }> = {
  GOOGLE: { label: "Google", tone: "gold", color: "#d7b46a" },
  APPLE: { label: "Apple", tone: "neutral", color: "#f4ebd8" },
  EMAIL: { label: "Email", tone: "teal", color: "#39d5c2" },
  GUEST: { label: "Guest", tone: "amber", color: "#e5a54b" },
  UNKNOWN: { label: "Unknown", tone: "neutral", color: "#6f7a75" },
};

export function platformKey(v: string | null | undefined): string {
  const k = (v ?? "UNKNOWN").toUpperCase();
  return k in PLATFORM_META ? k : "UNKNOWN";
}

export function methodKey(v: string | null | undefined): string {
  const k = (v ?? "UNKNOWN").toUpperCase();
  return k in METHOD_META ? k : "UNKNOWN";
}

export function PlatformBadge({ platform, size = "sm" }: { platform: string | null | undefined; size?: "sm" | "lg" }) {
  const k = platformKey(platform);
  const meta = PLATFORM_META[k];
  const icon = k === "ANDROID" ? <AndroidIcon /> : k === "IOS" ? <AppleIcon /> : null;
  return (
    <Badge tone={meta.tone} icon={icon} title={`Platform: ${meta.label}`} className={size === "lg" ? "px-2.5 py-1 text-xs" : undefined}>
      {meta.label}
    </Badge>
  );
}

export function SignupMethodBadge({ method, size = "sm" }: { method: string | null | undefined; size?: "sm" | "lg" }) {
  const k = methodKey(method);
  const meta = METHOD_META[k];
  const icon =
    k === "GOOGLE" ? <GoogleIcon /> : k === "APPLE" ? <AppleIcon /> : k === "EMAIL" ? <MailIcon /> : k === "GUEST" ? <GuestIcon /> : null;
  return (
    <Badge tone={meta.tone} icon={icon} title={`Signed up with ${meta.label}`} className={size === "lg" ? "px-2.5 py-1 text-xs" : undefined}>
      {meta.label}
    </Badge>
  );
}

/* --------------------------------------------------------- generic status */

const STATUS_TONES: Record<string, Tone> = {
  ACTIVE: "teal",
  ONLINE: "teal",
  LIVE: "teal",
  RUNNING: "teal",
  OPEN: "teal",
  PUBLISHED: "teal",
  ENABLED: "teal",
  COMPLETED: "emerald",
  RESOLVED: "emerald",
  CLOSED: "neutral",
  FINISHED: "emerald",
  VERIFIED: "emerald",
  APPROVED: "emerald",
  GRANTED: "emerald",
  PAID: "emerald",
  OK: "emerald",
  REGISTERING: "gold",
  SCHEDULED: "gold",
  PENDING: "amber",
  WAITING: "amber",
  IN_PROGRESS: "amber",
  AWAITING_PLAYER: "amber",
  DRAFT: "neutral",
  WARN: "amber",
  WARNED: "amber",
  SUSPENDED: "coral",
  BANNED: "coral",
  DELETED: "coral",
  CANCELLED: "coral",
  CANCELED: "coral",
  REFUNDED: "coral",
  REVOKED: "coral",
  FAILED: "coral",
  REJECTED: "coral",
  DENIED: "coral",
  EXPIRED: "neutral",
  DISABLED: "neutral",
  DISMISSED: "neutral",
  MISMATCH: "coral",
  HIGH: "coral",
  URGENT: "coral",
  CRITICAL: "coral",
  MEDIUM: "amber",
  NORMAL: "neutral",
  LOW: "neutral",
};

export function StatusBadge({ status, tone }: { status: string | null | undefined; tone?: Tone }) {
  if (!status) return <Badge>—</Badge>;
  const t = tone ?? STATUS_TONES[status.toUpperCase()] ?? "neutral";
  return (
    <Badge tone={t}>
      {t === "teal" && <span className="live-dot size-1.5 rounded-full bg-teal" aria-hidden />}
      {titleCase(status)}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const tone: Tone =
    role === "SUPER_ADMIN" ? "gold" : role === "FINANCE" ? "emerald" : role === "MODERATOR" ? "coral" : role === "SUPPORT" ? "teal" : role === "ANALYST" ? "violet" : "blue";
  return <Badge tone={tone}>{titleCase(role)}</Badge>;
}
