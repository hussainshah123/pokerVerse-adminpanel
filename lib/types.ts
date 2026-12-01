/**
 * Types for the admin console. Everything comes from the synced
 * `admin.contracts.ts`; the moderation routes reuse the older moderation
 * contract, whose views are mirrored here (kept loose on purpose).
 */
export type * from "./admin.contracts";

export type ModerationCategory = "CHEATING" | "COLLUSION" | "ABUSIVE_CHAT" | "BAD_NAME" | "SPAM" | "FRAUD" | "OTHER";
export const MODERATION_CATEGORIES: ModerationCategory[] = ["CHEATING", "COLLUSION", "ABUSIVE_CHAT", "BAD_NAME", "SPAM", "FRAUD", "OTHER"];
export type ModerationAction = "DISMISS" | "WARN" | "SUSPEND" | "BAN";

export interface QueueItemView {
  targetUserId: string;
  targetUsername: string;
  targetPlayerId: string;
  openReports: number;
  distinctReporters: number;
  reasons: Record<string, number>;
  priority: number;
  lastReportAt: number;
  priorSuspensions: number;
  currentlySuspended: boolean;
}

export interface ModerationReport {
  reportId: string;
  reporterId?: string;
  targetUserId?: string;
  reason: string;
  details?: string | null;
  status: string;
  createdAt: number;
  context?: unknown;
  [k: string]: unknown;
}

export interface ModerationSuspension {
  suspensionId: string;
  category: string;
  reason: string;
  startedAt: number;
  until: number | null;
  permanent: boolean;
  by?: string;
  liftedAt?: number | null;
  liftReason?: string | null;
  appeal?: { appealId: string; status: string; message: string; createdAt: number; decidedAt: number | null; response: string | null } | null;
}

export interface ModerationCase {
  user: { userId: string; username: string; playerId: string; status: string; createdAt: number; isGuest: boolean };
  reports: ModerationReport[];
  suspensions: ModerationSuspension[];
  audit: Array<{ id: string; at: number; actor: string; action: string; targetUserId?: string | null; details?: Record<string, unknown> }>;
}

export interface AppealItem {
  appealId: string;
  suspensionId?: string;
  status: "PENDING" | "UPHELD" | "OVERTURNED";
  message: string;
  createdAt: number;
  decidedAt: number | null;
  response: string | null;
  userId: string;
  username: string;
  suspension?: ModerationSuspension;
}
