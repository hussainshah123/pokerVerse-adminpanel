export const LEDGER_GROUPS = [
  { value: "PURCHASE", label: "Purchases" },
  { value: "REWARD", label: "Rewards" },
  { value: "TABLE", label: "Tables" },
  { value: "REFUND", label: "Refunds" },
];

/** Common transaction types (exact match). */
export const LEDGER_TYPES = [
  "WELCOME_BONUS",
  "DAILY_REWARD",
  "TABLE_BUY_IN",
  "TABLE_CASH_OUT",
  "PURCHASE",
  "ADMIN_ADJUSTMENT",
  "LEVEL_UP_REWARD",
  "ACHIEVEMENT_REWARD",
  "MISSION_REWARD",
  "SEASON_REWARD",
  "EVENT_REWARD",
  "TOURNAMENT_ENTRY",
  "TOURNAMENT_REFUND",
  "TOURNAMENT_PRIZE",
  "PURCHASE_REFUND",
  "CHIP_DEBT_REPAYMENT",
  "AD_REWARD",
].map((v) => ({ value: v, label: v.toLowerCase().replace(/_/g, " ") }));

/** YYYY-MM-DD (UTC) → epoch ms; `end` = end of that day. */
export function dayToMs(day: string | undefined, end = false): number | undefined {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const ms = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(ms) ? ms + (end ? 86_399_999 : 0) : undefined;
}
