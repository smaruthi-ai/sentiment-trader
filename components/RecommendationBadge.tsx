import type { Recommendation } from "@/lib/types";

const STYLES: Record<Recommendation, string> = {
  bullish: "bg-positive/15 text-positive border-positive/30",
  bearish: "bg-negative/15 text-negative border-negative/30",
  neutral: "bg-neutral/15 text-neutral border-neutral/30",
};

const LABELS: Record<Recommendation, string> = {
  bullish: "Bullish",
  bearish: "Bearish",
  neutral: "Neutral",
};

export function RecommendationBadge({ value }: { value: Recommendation }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[value]}`}
    >
      {LABELS[value]}
    </span>
  );
}
