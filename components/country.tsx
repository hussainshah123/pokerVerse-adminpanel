import { countryName, flag } from "@/lib/countries";

/** Flag + country name, with where it came from (profile, IP or the phone's region) and other countries seen. */
export function CountryCell({
  country,
  source,
  seen = [],
  profileCountry,
}: {
  country: string | null;
  source?: "IP" | "DEVICE" | null;
  seen?: string[];
  profileCountry?: boolean;
}) {
  if (!country) return <span className="text-subtle">—</span>;
  const others = seen.filter((c) => c !== country);
  const via = profileCountry ? "profile" : source === "IP" ? "network (IP)" : source === "DEVICE" ? "phone region" : null;
  return (
    <div className="text-xs leading-tight" title={others.length ? `Also seen: ${others.map(countryName).join(", ")}` : undefined}>
      <p className="whitespace-nowrap text-sm">
        <span aria-hidden className="mr-1">{flag(country)}</span>
        {countryName(country)}
      </p>
      {via && <p className="text-subtle">via {via}</p>}
      {others.length > 0 && <p className="text-[11px] text-amber-300">also {others.join(", ")}</p>}
    </div>
  );
}
