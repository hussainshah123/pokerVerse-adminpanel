"use client";

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ActionState, FormAction } from "@/lib/action-state";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button";
import { toast } from "./toast";
import { cn } from "@/lib/cn";
import type { TableDesignView } from "@/lib/admin.contracts";
import { TableDesignField } from "../table-design-field";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "checkbox" | "date" | "datetime-local" | "password" | "email" | "url" | "json" | "tableDesign";
  required?: boolean;
  defaultValue?: string | number | boolean | null;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  step?: number;
  minLength?: number;
  rows?: number;
  /** Spans the full width in the 2-column grid. */
  wide?: boolean;
};

export function FormFields({ fields, idPrefix }: { fields: FieldDef[]; idPrefix: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.name}`;
        const type = f.type ?? "text";
        const wide = f.wide ?? (type === "textarea" || type === "json");
        const helpId = f.help ? `${id}-help` : undefined;
        if (type === "tableDesign") {
          const initial = typeof f.defaultValue === "string" && f.defaultValue ? (JSON.parse(f.defaultValue) as TableDesignView) : null;
          return <TableDesignField key={f.name} name={f.name} defaultValue={initial} />;
        }
        if (type === "checkbox") {
          return (
            <label key={f.name} htmlFor={id} className={cn("flex items-center gap-2 text-sm text-ivory", wide && "sm:col-span-2")}>
              <input
                id={id}
                name={f.name}
                type="checkbox"
                value="true"
                defaultChecked={!!f.defaultValue}
                className="size-4 accent-[#d7b46a]"
                aria-describedby={helpId}
              />
              {f.label}
              {f.help && (
                <span id={helpId} className="text-xs text-muted">
                  — {f.help}
                </span>
              )}
            </label>
          );
        }
        return (
          <div key={f.name} className={cn(wide && "sm:col-span-2")}>
            <label htmlFor={id} className="label">
              {f.label}
              {f.required && <span className="ml-0.5 text-coral" aria-hidden>*</span>}
            </label>
            {type === "textarea" || type === "json" ? (
              <textarea
                id={id}
                name={f.name}
                required={f.required}
                minLength={f.minLength}
                rows={f.rows ?? (type === "json" ? 8 : 3)}
                defaultValue={f.defaultValue == null ? undefined : String(f.defaultValue)}
                placeholder={f.placeholder}
                aria-describedby={helpId}
                className={cn("input", type === "json" && "font-mono text-xs")}
              />
            ) : type === "select" ? (
              <select
                id={id}
                name={f.name}
                required={f.required}
                defaultValue={f.defaultValue == null ? "" : String(f.defaultValue)}
                aria-describedby={helpId}
                className="input"
              >
                {!f.required && <option value="">—</option>}
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                name={f.name}
                type={type}
                required={f.required}
                min={f.min}
                max={f.max}
                step={f.step}
                minLength={f.minLength}
                defaultValue={f.defaultValue == null ? undefined : String(f.defaultValue)}
                placeholder={f.placeholder}
                aria-describedby={helpId}
                autoComplete={type === "password" ? "new-password" : "off"}
                className="input"
              />
            )}
            {f.help && (
              <p id={helpId} className="mt-1 text-xs text-subtle">
                {f.help}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SecretResult({ data }: { data?: Record<string, unknown> }) {
  if (!data) return null;
  const entries = Object.entries(data).filter(([, v]) => typeof v === "string" || typeof v === "number");
  if (!entries.length) return null;
  return (
    <div className="mt-3 rounded-md border border-gold/40 bg-gold/5 p-3 text-xs">
      {entries.map(([k, v]) => (
        <p key={k}>
          <span className="text-muted">{k}: </span>
          <code className="font-mono text-gold select-all">{String(v)}</code>
        </p>
      ))}
    </div>
  );
}

/**
 * A button that opens a modal form bound to a Server Action. Use for every
 * mutation; set `requireReason` for destructive / financial operations and
 * `confirmPhrase` for the most dangerous ones.
 */
export function ActionDialog({
  action,
  label,
  title,
  description,
  fields = [],
  hidden,
  variant = "secondary",
  size = "sm",
  submitLabel,
  danger,
  requireReason,
  confirmPhrase,
  icon,
  keepOpenOnSuccess,
  wide,
}: {
  action: FormAction;
  label: ReactNode;
  title: string;
  description?: ReactNode;
  fields?: FieldDef[];
  hidden?: Record<string, string | number | undefined>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  submitLabel?: string;
  danger?: boolean;
  requireReason?: boolean;
  confirmPhrase?: string;
  icon?: ReactNode;
  keepOpenOnSuccess?: boolean;
  /** Wider dialog (e.g. the table designer). */
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  const [phrase, setPhrase] = useState("");
  const lastAt = useRef<number | null>(null);

  useEffect(() => {
    if (!state || state.at === lastAt.current) return;
    lastAt.current = state.at;
    toast(state.message, state.ok ? "success" : "error");
    if (state.ok && !keepOpenOnSuccess && !state.data) {
      formRef.current?.reset();
      dialogRef.current?.close();
    }
  }, [state, keepOpenOnSuccess]);

  const allFields: FieldDef[] = requireReason
    ? [
        ...fields,
        {
          name: "reason",
          label: "Reason (recorded in the audit log)",
          type: "textarea",
          required: true,
          minLength: 5,
          placeholder: "Why are you doing this? Include ticket / case references.",
        },
      ]
    : fields;

  const blocked = confirmPhrase ? phrase.trim() !== confirmPhrase : false;

  return (
    <>
      <button
        type="button"
        className={buttonClass(danger && variant === "secondary" ? "danger" : variant, size)}
        onClick={() => {
          setPhrase("");
          dialogRef.current?.showModal();
        }}
      >
        {icon}
        {label}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        className={cn("m-auto rounded-xl", wide ? "w-[min(920px,calc(100vw-2rem))]" : "w-[min(560px,calc(100vw-2rem))]", " border border-line-strong bg-panel p-0 text-ivory shadow-2xl")}
      >
        <form ref={formRef} action={formAction} className="flex max-h-[85vh] flex-col">
          <div className={cn("border-b px-5 py-4", danger ? "border-coral/30" : "border-line")}>
            <h2 id={`${id}-title`} className={cn("font-display text-lg font-semibold", danger ? "text-coral" : "text-gold")}>
              {title}
            </h2>
            {description && <div className="mt-1 text-sm text-muted">{description}</div>}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {hidden &&
              Object.entries(hidden).map(([k, v]) =>
                v === undefined ? null : <input key={k} type="hidden" name={k} value={String(v)} />,
              )}
            {allFields.length > 0 && <FormFields fields={allFields} idPrefix={id} />}
            {confirmPhrase && (
              <div>
                <label htmlFor={`${id}-confirm`} className="label">
                  Type <span className="font-mono text-coral normal-case">{confirmPhrase}</span> to confirm
                </label>
                <input
                  id={`${id}-confirm`}
                  className="input font-mono"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  autoComplete="off"
                />
              </div>
            )}
            {state && !state.ok && (
              <p role="alert" className="rounded-md border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral">
                {state.message}
              </p>
            )}
            {state?.ok && state.data && (
              <>
                <p className="text-sm text-teal">{state.message}</p>
                <SecretResult data={state.data} />
              </>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
            <button type="button" className={buttonClass("ghost")} onClick={() => dialogRef.current?.close()}>
              {state?.ok && state.data ? "Close" : "Cancel"}
            </button>
            <button type="submit" disabled={pending || blocked} className={buttonClass(danger ? "danger" : "primary")}>
              {pending ? "Working…" : (submitLabel ?? title)}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Same as ActionDialog but rendered inline (e.g. settings / editors). */
export function ActionForm({
  action,
  fields,
  hidden,
  submitLabel = "Save",
  requireReason,
  className,
  danger,
}: {
  action: FormAction;
  fields: FieldDef[];
  hidden?: Record<string, string | number | undefined>;
  submitLabel?: string;
  requireReason?: boolean;
  className?: string;
  danger?: boolean;
}) {
  const id = useId();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  const lastAt = useRef<number | null>(null);
  useEffect(() => {
    if (!state || state.at === lastAt.current) return;
    lastAt.current = state.at;
    toast(state.message, state.ok ? "success" : "error");
  }, [state]);
  const allFields: FieldDef[] = requireReason
    ? [...fields, { name: "reason", label: "Reason (audit log)", type: "text", required: true, minLength: 5, wide: true }]
    : fields;
  return (
    <form action={formAction} className={cn("space-y-3", className)}>
      {hidden &&
        Object.entries(hidden).map(([k, v]) => (v === undefined ? null : <input key={k} type="hidden" name={k} value={String(v)} />))}
      <FormFields fields={allFields} idPrefix={id} />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-coral">
          {state.message}
        </p>
      )}
      <div className="flex justify-end">
        <button type="submit" disabled={pending} className={buttonClass(danger ? "danger" : "primary")}>
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
