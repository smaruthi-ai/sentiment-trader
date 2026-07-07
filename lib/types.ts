export type Timeframe = "1h" | "24h" | "7d";

export const TIMEFRAMES: Timeframe[] = ["1h", "24h", "7d"];

export interface Stock {
  ticker: string;
  name: string;
  sector: string;
}

export type SentimentLabel = "positive" | "neutral" | "negative";

export interface SentimentResult {
  label: SentimentLabel;
  score: number; // -1..1, negative = bearish, positive = bullish
  confidence: number; // 0..1
}

export interface SocialPost {
  id: string;
  ticker: string;
  author: string;
  text: string;
  timestamp: number; // epoch ms
  likes: number;
  reposts: number;
  sentiment: SentimentResult;
}

export interface PredictionMarket {
  id: string;
  ticker: string;
  question: string;
  probability: number; // 0..1, probability of the bullish outcome
  volume: number; // total $ traded, cumulative
  liquidity: number;
  updated: number;
}

export interface PricePoint {
  timestamp: number;
  price: number;
}

export interface SeriesPoint {
  timestamp: number;
  value: number;
}

export interface TickerAggregate {
  ticker: string;
  name: string;
  sector: string;
  timeframe: Timeframe;
  mentionVolume: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positiveShare: number; // 0..1
  avgSentimentScore: number; // -1..1
  sentimentStrength: number; // 0..1, magnitude-weighted conviction
  momentum: number; // % change in mention volume vs prior equal-length window
  sentimentTrend: SeriesPoint[];
  volumeTrend: SeriesPoint[];
}

export type Recommendation = "bullish" | "bearish" | "neutral";

export interface TradingSignal {
  ticker: string;
  compositeScore: number; // -1..1
  recommendation: Recommendation;
  components: {
    sentimentScore: number;
    predictionMarketSignal: number | null; // -1..1, centered probability
    priceMomentum: number; // -1..1 normalized
  };
  rationale: string;
}

export interface LeaderboardEntry {
  ticker: string;
  name: string;
  sector: string;
  rank: number;
  mentionVolume: number;
  positiveShare: number;
  sentimentStrength: number;
  avgSentimentScore: number;
  momentum: number;
  compositeScore: number;
  predictionMarketProbability: number | null;
  recommendation: Recommendation;
}

export interface StockDetail {
  now: number;
  stock: Stock;
  aggregate: TickerAggregate;
  signal: TradingSignal;
  market: PredictionMarket | null;
  priceHistory: PricePoint[];
  recentPosts: SocialPost[];
}
