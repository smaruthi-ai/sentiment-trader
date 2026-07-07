import type {
  LeaderboardEntry,
  PricePoint,
  Recommendation,
  TickerAggregate,
  Timeframe,
  TradingSignal,
} from "./types";
import { aggregateAll, aggregateTicker, timeframeMs } from "./aggregate";
import { getMarket, getNow, getPriceHistory } from "./store";

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function priceMomentumFor(ticker: string, timeframe: Timeframe): number {
  const history = getPriceHistory(ticker);
  if (history.length < 2) return 0;

  const now = getNow();
  const windowStart = now - timeframeMs(timeframe);
  const inWindow = history.filter((p: PricePoint) => p.timestamp >= windowStart);
  const series = inWindow.length >= 2 ? inWindow : history.slice(-2);

  const first = series[0].price;
  const last = series[series.length - 1].price;
  const pctChange = (last - first) / first;
  // Squash large swings into [-1, 1] without clipping small moves too hard.
  return Number(Math.tanh(pctChange * 8).toFixed(3));
}

function describeRecommendation(score: number): Recommendation {
  if (score > 0.15) return "bullish";
  if (score < -0.15) return "bearish";
  return "neutral";
}

export function computeTradingSignal(
  ticker: string,
  timeframe: Timeframe,
  aggregate: TickerAggregate
): TradingSignal {
  const market = getMarket(ticker);
  const predictionMarketSignal = market ? (market.probability - 0.5) * 2 : null;
  const priceMomentum = priceMomentumFor(ticker, timeframe);
  const sentimentScore = aggregate.avgSentimentScore;

  const weights =
    predictionMarketSignal === null
      ? { sentiment: 0.65, market: 0, price: 0.35 }
      : { sentiment: 0.45, market: 0.35, price: 0.2 };

  const compositeScore = clamp(
    sentimentScore * weights.sentiment +
      (predictionMarketSignal ?? 0) * weights.market +
      priceMomentum * weights.price,
    -1,
    1
  );

  const recommendation = describeRecommendation(compositeScore);

  const sentimentPhrase =
    aggregate.mentionVolume === 0
      ? "no recent social mentions"
      : `${Math.round(aggregate.positiveShare * 100)}% of ${aggregate.mentionVolume} recent mentions positive (avg score ${sentimentScore.toFixed(2)}, ${
          aggregate.sentimentStrength > 0.5 ? "strong" : aggregate.sentimentStrength > 0.25 ? "moderate" : "weak"
        } conviction)`;

  const marketPhrase =
    market === null
      ? "no active prediction market"
      : `Polymarket pricing ${Math.round(market.probability * 100)}% odds of upside`;

  const pricePhrase =
    priceMomentum > 0.1
      ? "price trending up over this window"
      : priceMomentum < -0.1
      ? "price trending down over this window"
      : "price roughly flat over this window";

  const rationale = `${sentimentPhrase}; ${marketPhrase}; ${pricePhrase}.`;

  return {
    ticker,
    compositeScore: Number(compositeScore.toFixed(3)),
    recommendation,
    components: {
      sentimentScore: Number(sentimentScore.toFixed(3)),
      predictionMarketSignal:
        predictionMarketSignal === null ? null : Number(predictionMarketSignal.toFixed(3)),
      priceMomentum,
    },
    rationale,
  };
}

/**
 * "Most positively discussed" leaderboard score: volume of positive
 * mentions, weighted by sentiment strength (conviction) and boosted by
 * positive discussion momentum. Distinct from the trading signal composite,
 * which also folds in prediction-market odds and price action.
 */
function attentionScore(aggregate: TickerAggregate): number {
  const momentumBoost = 1 + clamp(aggregate.momentum, -0.5, 1.5) * 0.3;
  return aggregate.positiveCount * (0.5 + 0.5 * aggregate.sentimentStrength) * momentumBoost;
}

export function computeLeaderboard(timeframe: Timeframe): LeaderboardEntry[] {
  const aggregates = aggregateAll(timeframe);

  const scored = aggregates.map((aggregate) => {
    const signal = computeTradingSignal(aggregate.ticker, timeframe, aggregate);
    const market = getMarket(aggregate.ticker);
    return {
      aggregate,
      signal,
      market,
      attention: attentionScore(aggregate),
    };
  });

  scored.sort((a, b) => b.attention - a.attention);

  return scored.map((entry, i): LeaderboardEntry => ({
    ticker: entry.aggregate.ticker,
    name: entry.aggregate.name,
    sector: entry.aggregate.sector,
    rank: i + 1,
    mentionVolume: entry.aggregate.mentionVolume,
    positiveShare: entry.aggregate.positiveShare,
    sentimentStrength: entry.aggregate.sentimentStrength,
    avgSentimentScore: entry.aggregate.avgSentimentScore,
    momentum: entry.aggregate.momentum,
    compositeScore: entry.signal.compositeScore,
    predictionMarketProbability: entry.market?.probability ?? null,
    recommendation: entry.signal.recommendation,
  }));
}

export function computeStockSignal(ticker: string, timeframe: Timeframe) {
  const aggregate = aggregateTicker(ticker, timeframe);
  if (!aggregate) return null;
  return computeTradingSignal(ticker, timeframe, aggregate);
}
