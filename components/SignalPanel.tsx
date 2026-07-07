import { formatSigned } from "@/lib/format";
import type { TradingSignal } from "@/lib/types";
import { RecommendationBadge } from "./RecommendationBadge";
import { SignedScoreBar } from "./SentimentShareBar";

export function SignalPanel({ signal }: { signal: TradingSignal }) {
  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-300">Trading signal</h3>
        <RecommendationBadge value={signal.recommendation} />
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Bearish</span>
          <span className="font-mono text-slate-300">
            {formatSigned(signal.compositeScore)}
          </span>
          <span>Bullish</span>
        </div>
        <div className="mt-1">
          <SignedScoreBar value={signal.compositeScore} />
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-400">{signal.rationale}</p>

      <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
        <Component label="Social sentiment" value={signal.components.sentimentScore} />
        {signal.components.predictionMarketSignal !== null && (
          <Component
            label="Polymarket odds"
            value={signal.components.predictionMarketSignal}
          />
        )}
        <Component label="Price momentum" value={signal.components.priceMomentum} />
      </div>
    </div>
  );
}

function Component({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-slate-500">
        <span>{label}</span>
        <span className="font-mono">{formatSigned(value)}</span>
      </div>
      <SignedScoreBar value={value} />
    </div>
  );
}
