/** ISO 3166-1 alpha-2 helpers for the console (names via Intl, flags via regional indicators). */
const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });

export function countryName(code: string | null | undefined): string {
  if (!code) return "Unknown";
  if (code === "ZZ") return "Unknown";
  return names.of(code) ?? code;
}

export function flag(code: string | null | undefined): string {
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ") return "🏳️";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Every ISO region Intl knows, sorted by name (for the country filter). */
export const COUNTRY_OPTIONS: Array<{ value: string; label: string }> = (() => {
  const out: Array<{ value: string; label: string }> = [];
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const n = names.of(code);
      if (n && n !== code && !/^(EU|EZ|UN|QO|XA|XB|ZZ)$/.test(code)) out.push({ value: code, label: `${flag(code)} ${n}` });
    }
  }
  return out.sort((x, y) => x.label.slice(3).localeCompare(y.label.slice(3)));
})();
