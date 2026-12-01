const PATHS: Record<string, string> = {
  dashboard: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  players: "M16 11a4 4 0 10-4-4 4 4 0 004 4zm-8 0a3 3 0 10-3-3 3 3 0 003 3zm0 2c-2.7 0-6 1.3-6 4v2h8v-2c0-1.2.5-2.3 1.4-3.1A10 10 0 008 13zm8 0c-3 0-8 1.5-8 4.5V20h16v-2.5c0-3-5-4.5-8-4.5z",
  live: "M12 8a4 4 0 100 8 4 4 0 000-8zM4.9 4.9a10 10 0 000 14.2l1.4-1.4a8 8 0 010-11.4L4.9 4.9zm14.2 0l-1.4 1.4a8 8 0 010 11.4l1.4 1.4a10 10 0 000-14.2z",
  tables: "M12 3C6.5 3 2 6.6 2 11s4.5 8 10 8 10-3.6 10-8-4.5-8-10-8zm0 13c-4.4 0-8-2.2-8-5s3.6-5 8-5 8 2.2 8 5-3.6 5-8 5z",
  wallet: "M21 7H5a2 2 0 010-4h14v2H5v0h16v14H5a2 2 0 01-2-2V5m14 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  billing: "M3 6h18v12H3zM3 10h18M7 15h4",
  trophy: "M7 4h10v3a5 5 0 01-10 0V4zm-3 1h3v2a3 3 0 01-3-3V5zm16 0h-3v2a3 3 0 003-3V5zM10 14h4v3h3v3H7v-3h3v-3z",
  clubs: "M12 2a4 4 0 00-3.9 4.9A4 4 0 107 15c1 0 2-.4 2.7-1L9 18h-1v2h8v-2h-1l-.7-4c.7.6 1.7 1 2.7 1a4 4 0 10-1.1-8.1A4 4 0 0012 2z",
  gift: "M20 8h-3.2A3 3 0 0012 4.4 3 3 0 007.2 8H4v4h1v8h14v-8h1V8zm-7 0V7a1 1 0 112 0 1 1 0 01-1 1h-1zm-2 0h-1a1 1 0 111-1v1zM7 12h4v6H7v-6zm6 0h4v6h-4v-6z",
  content: "M4 4h16v4H4zM4 10h10v2H4zM4 14h16v2H4zM4 18h12v2H4z",
  shield: "M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z",
  support: "M12 2a9 9 0 00-9 9v6a3 3 0 003 3h2v-8H5v-1a7 7 0 0114 0v1h-3v8h3v1h-6v2h6a2 2 0 002-2V11a9 9 0 00-9-9z",
  chart: "M4 20V10h3v10H4zm6 0V4h3v16h-3zm6 0v-7h3v7h-3z",
  settings: "M19.4 13a7.6 7.6 0 000-2l2.1-1.6-2-3.4-2.5 1a7.4 7.4 0 00-1.7-1L15 3h-4l-.3 2.6a7.4 7.4 0 00-1.7 1l-2.5-1-2 3.4L6.6 11a7.6 7.6 0 000 2l-2.1 1.6 2 3.4 2.5-1a7.4 7.4 0 001.7 1L11 21h4l.3-2.6a7.4 7.4 0 001.7-1l2.5 1 2-3.4-2.1-1.6zM13 15a3 3 0 110-6 3 3 0 010 6z",
  key: "M7 14a4 4 0 113.9-5H22v3h-2v3h-3v-3h-6.1A4 4 0 017 14zm0-2a2 2 0 100-4 2 2 0 000 4z",
  account: "M12 12a5 5 0 10-5-5 5 5 0 005 5zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z",
};

export function NavIcon({ name, className = "size-4" }: { name: string; className?: string }) {
  const d = PATHS[name] ?? PATHS.dashboard;
  const stroke = name === "billing" || name === "wallet";
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill={stroke ? "none" : "currentColor"} stroke={stroke ? "currentColor" : undefined} strokeWidth={stroke ? 1.8 : undefined}>
      <path d={d} />
    </svg>
  );
}
