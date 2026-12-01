export type ActionState = {
  ok: boolean;
  message: string;
  /** Monotonic marker so the client can tell repeated results apart. */
  at: number;
  /** Optional payload (e.g. a created id, or a one-time secret to display). */
  data?: Record<string, unknown>;
} | null;

export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;
