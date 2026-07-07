export function SentimentShareBar({
  positive,
  neutral,
  negative,
}: {
  positive: number;
  neutral: number;
  negative: number;
}) {
  const total = Math.max(1, positive + neutral + negative);
  const pPct = (positive / total) * 100;
  const nPct = (neutral / total) * 100;
  const gPct = (negative / total) * 100;

  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-border">
      <div style={{ width: `${pPct}%` }} className="bg-positive" />
      <div style={{ width: `${nPct}%` }} className="bg-neutral" />
      <div style={{ width: `${gPct}%` }} className="bg-negative" />
    </div>
  );
}

export function SignedScoreBar({ value }: { value: number }) {
  const clamped = Math.max(-1, Math.min(1, value));
  const pct = Math.abs(clamped) * 50;
  const positive = clamped >= 0;
  return (
    <div className="relative h-2 w-full rounded-full bg-border">
      <div className="absolute left-1/2 top-0 h-2 w-px bg-slate-500" />
      <div
        className={`absolute top-0 h-2 rounded-full ${positive ? "bg-positive" : "bg-negative"}`}
        style={
          positive
            ? { left: "50%", width: `${pct}%` }
            : { right: "50%", width: `${pct}%` }
        }
      />
    </div>
  );
}
