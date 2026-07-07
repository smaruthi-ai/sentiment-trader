import { formatPercent, formatUsd } from "@/lib/format";
import type { PredictionMarket } from "@/lib/types";

export function PredictionMarketCard({ market }: { market: PredictionMarket | null }) {
  if (!market) {
    return (
      <div className="rounded-lg border border-border bg-panel p-4 text-sm text-slate-500">
        No active Polymarket market for this ticker.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      <h3 className="text-sm font-semibold text-slate-300">Polymarket</h3>
      <p className="mt-2 text-sm text-slate-200">{market.question}</p>
      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        <div>
          <div className="text-lg font-bold text-slate-100">
            {formatPercent(market.probability)}
          </div>
          <div className="text-xs text-slate-500">Probability</div>
        </div>
        <div>
          <div className="text-lg font-bold text-slate-100">{formatUsd(market.volume)}</div>
          <div className="text-xs text-slate-500">Volume</div>
        </div>
        <div>
          <div className="text-lg font-bold text-slate-100">{formatUsd(market.liquidity)}</div>
          <div className="text-xs text-slate-500">Liquidity</div>
        </div>
      </div>
    </div>
  );
}
