import Link from "next/link";
import { buttonClass } from "./button";

export type FilterField =
  | { type: "search"; name: string; label: string; placeholder?: string }
  | { type: "text"; name: string; label: string; placeholder?: string }
  | { type: "date"; name: string; label: string }
  | { type: "select"; name: string; label: string; options: Array<{ value: string; label: string }>; allLabel?: string };

/**
 * Plain GET form: filters live in the URL, so they are shareable, survive
 * reloads and work without JavaScript. Submitting resets the cursor.
 */
export function FilterBar({
  path,
  fields,
  values,
  keep,
}: {
  path: string;
  fields: FilterField[];
  values: Record<string, string>;
  /** Params to carry over (e.g. the active tab). */
  keep?: string[];
}) {
  const hasActive = fields.some((f) => values[f.name]);
  return (
    <form method="GET" action={path} role="search" className="mb-4 flex flex-wrap items-end gap-3">
      {keep?.map((k) => (values[k] ? <input key={k} type="hidden" name={k} value={values[k]} /> : null))}
      {fields.map((f) => {
        const id = `filter-${f.name}`;
        return (
          <div key={f.name} className={f.type === "search" ? "min-w-[220px] flex-1" : "min-w-[140px]"}>
            <label htmlFor={id} className="label">
              {f.label}
            </label>
            {f.type === "select" ? (
              <select id={id} name={f.name} defaultValue={values[f.name] ?? ""} className="input">
                <option value="">{f.allLabel ?? "All"}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                name={f.name}
                type={f.type === "date" ? "date" : f.type === "search" ? "search" : "text"}
                defaultValue={values[f.name] ?? ""}
                placeholder={"placeholder" in f ? f.placeholder : undefined}
                className="input"
              />
            )}
          </div>
        );
      })}
      <div className="flex gap-2">
        <button type="submit" className={buttonClass("primary")}>
          Apply
        </button>
        {hasActive && (
          <Link
            href={
              keep?.some((k) => values[k])
                ? `${path}?${new URLSearchParams(Object.fromEntries(keep.filter((k) => values[k]).map((k) => [k, values[k]])))}`
                : path
            }
            className={buttonClass("ghost")}
          >
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}
