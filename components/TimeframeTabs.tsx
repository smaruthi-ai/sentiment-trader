"use client";

import { TIMEFRAMES, type Timeframe } from "@/lib/types";

const LABELS: Record<Timeframe, string> = { "1h": "1H", "24h": "24H", "7d": "7D" };

export function TimeframeTabs({
  value,
  onChange,
}: {
  value: Timeframe;
  onChange: (tf: Timeframe) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-panel p-1">
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf}
          onClick={() => onChange(tf)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            value === tf
              ? "bg-slate-100 text-slate-900"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {LABELS[tf]}
        </button>
      ))}
    </div>
  );
}
