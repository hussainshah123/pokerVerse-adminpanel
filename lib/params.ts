export type SearchParams = Record<string, string | string[] | undefined>;

export function str(sp: SearchParams, key: string): string | undefined {
  const v = sp[key];
  const s = Array.isArray(v) ? v[0] : v;
  return s === undefined || s === "" ? undefined : s;
}

export function int(sp: SearchParams, key: string, fallback?: number): number | undefined {
  const s = str(sp, key);
  const n = s === undefined ? NaN : Number.parseInt(s, 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Flattens search params into a plain string map (first value wins). */
export function flat(sp: SearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(sp)) {
    const v = str(sp, k);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/** Builds `path?…` from current params with overrides (undefined/'' removes a key). */
export function hrefWith(path: string, current: Record<string, string>, changes: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams(current);
  for (const [k, v] of Object.entries(changes)) {
    if (v === undefined || v === null || v === "") sp.delete(k);
    else sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `${path}?${s}` : path;
}
