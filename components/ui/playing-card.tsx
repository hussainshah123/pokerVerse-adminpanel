const SUITS: Record<string, { s: string; red: boolean }> = {
  s: { s: "♠", red: false },
  h: { s: "♥", red: true },
  d: { s: "♦", red: true },
  c: { s: "♣", red: false },
};

/** Renders a public card such as "As", "Td", "10h". */
export function PlayingCard({ card }: { card: string }) {
  const suit = SUITS[card.slice(-1).toLowerCase()];
  const rank = card.slice(0, -1).toUpperCase().replace("T", "10");
  if (!suit) return <span className="font-mono text-xs">{card}</span>;
  return (
    <span
      className={`inline-flex h-14 w-10 flex-col items-center justify-center rounded-md border border-[#d9cfb8] bg-ivory font-semibold shadow ${suit.red ? "text-[#b3322c]" : "text-ink"}`}
      aria-label={`${rank} of ${{ "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" }[suit.s]}`}
    >
      <span className="text-sm leading-none">{rank}</span>
      <span className="text-lg leading-none">{suit.s}</span>
    </span>
  );
}
