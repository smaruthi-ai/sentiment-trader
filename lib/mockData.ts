import type {
  PricePoint,
  PredictionMarket,
  SocialPost,
  Stock,
} from "./types";
import { analyzeSentiment } from "./sentiment";

export const STOCK_UNIVERSE: Stock[] = [
  { ticker: "NVDA", name: "NVIDIA Corp", sector: "Semiconductors" },
  { ticker: "TSLA", name: "Tesla Inc", sector: "Automotive" },
  { ticker: "AAPL", name: "Apple Inc", sector: "Consumer Tech" },
  { ticker: "MSFT", name: "Microsoft Corp", sector: "Software" },
  { ticker: "AMZN", name: "Amazon.com Inc", sector: "E-commerce" },
  { ticker: "META", name: "Meta Platforms", sector: "Social Media" },
  { ticker: "GOOGL", name: "Alphabet Inc", sector: "Internet" },
  { ticker: "AMD", name: "Advanced Micro Devices", sector: "Semiconductors" },
  { ticker: "PLTR", name: "Palantir Technologies", sector: "Software" },
  { ticker: "COIN", name: "Coinbase Global", sector: "Crypto/Fintech" },
  { ticker: "GME", name: "GameStop Corp", sector: "Retail" },
  { ticker: "NFLX", name: "Netflix Inc", sector: "Media" },
  { ticker: "SOFI", name: "SoFi Technologies", sector: "Fintech" },
  { ticker: "RIVN", name: "Rivian Automotive", sector: "Automotive" },
  { ticker: "BA", name: "Boeing Co", sector: "Aerospace" },
];

const POSITIVE_TEMPLATES = [
  "$TICKER is absolutely mooning right now, this breakout looks real 🚀",
  "Just added more $TICKER, earnings beat was massive and guidance was even better",
  "$TICKER upgraded by three analysts this week, bullish momentum building fast",
  "The chart on $TICKER is the strongest setup I've seen all quarter, huge gains ahead",
  "$TICKER crushed estimates again, this company keeps printing profits",
  "Loving the $TICKER rally, record volume and buyers stepping in aggressively",
  "$TICKER long calls printing, this stock is undervalued relative to growth 📈",
  "Everyone sleeping on $TICKER, smashed guidance and the stock is still cheap",
  "$TICKER just hit an all-time high, bulls firmly in control here",
  "Accumulating $TICKER on every dip, the fundamentals are only getting stronger",
];

const NEGATIVE_TEMPLATES = [
  "$TICKER is tanking after that disappointing guidance, ugly chart",
  "Sold my $TICKER position, downgrade this morning and the trend is bearish",
  "$TICKER missed earnings badly, layoffs rumored next quarter too",
  "This $TICKER selloff feels like it has more room to fall, overvalued still",
  "$TICKER puts printing, weak demand numbers crushing the stock 📉",
  "Getting worried about $TICKER, lawsuit headlines and declining margins",
  "$TICKER crashing on the open, no buyers stepping in at all",
  "Another rough day for $TICKER, this stock keeps disappointing longs",
  "$TICKER looks like a bubble finally popping, short interest climbing",
  "Dumped my $TICKER shares, management guidance was terrible this call",
];

const NEUTRAL_TEMPLATES = [
  "Watching $TICKER closely into earnings next week, could go either way",
  "$TICKER trading sideways today, low volume ahead of the Fed decision",
  "Anyone have thoughts on $TICKER's new product roadmap for next year?",
  "$TICKER holding support at the 50-day moving average for now",
  "Not sure what to make of $TICKER's latest filing, seems mixed",
  "$TICKER volume is quiet today, waiting for a catalyst",
  "Curious how $TICKER performs after the conference this week",
  "$TICKER unchanged premarket, analysts split on the price target",
  "Reading through $TICKER's 10-Q, nothing that jumps out either way",
  "$TICKER options market pricing in a modest move post-earnings",
];

const AUTHORS = [
  "tradewinds_dan", "alpha_hunter", "chartqueen", "vol_surface", "marketmover99",
  "swingtrader_j", "quant_rae", "options_owl", "deepvalue_dev", "macro_maddie",
  "riskoff_ryan", "bull_run_bex", "shortseller_sam", "indexdad", "cathiebot_fan",
];

export interface RandomSource {
  next(): number;
}

class Mulberry32 implements RandomSource {
  private state: number;
  constructor(seed: number) {
    this.state = seed >>> 0;
  }
  next(): number {
    this.state |= 0;
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export function createRng(seed: number): RandomSource {
  return new Mulberry32(seed);
}

function pick<T>(arr: T[], rng: RandomSource): T {
  return arr[Math.floor(rng.next() * arr.length)];
}

/**
 * Bias in [-1, 1] controlling how likely a generated post for this ticker
 * leans positive vs negative. Stored per-ticker and slowly drifted by the
 * live store to simulate shifting narratives over time.
 */
export function initialBiasFor(ticker: string, rng: RandomSource): number {
  // A few tickers get a strong deliberate lean so the leaderboard has clear
  // "most positively discussed" winners in the demo; the rest are randomized.
  const scripted: Record<string, number> = {
    NVDA: 0.6, PLTR: 0.55, AMD: 0.4, GME: -0.3, BA: -0.45, RIVN: -0.25,
  };
  if (ticker in scripted) return scripted[ticker];
  return rng.next() * 1.6 - 0.8;
}

export function generatePost(
  ticker: string,
  timestamp: number,
  bias: number,
  rng: RandomSource
): SocialPost {
  // Bias shifts the probability of drawing from each template pool.
  const positiveP = 0.34 + bias * 0.28;
  const negativeP = 0.34 - bias * 0.28;
  const roll = rng.next();

  let template: string;
  if (roll < positiveP) {
    template = pick(POSITIVE_TEMPLATES, rng);
  } else if (roll < positiveP + negativeP) {
    template = pick(NEGATIVE_TEMPLATES, rng);
  } else {
    template = pick(NEUTRAL_TEMPLATES, rng);
  }

  const text = template.replace(/\$TICKER/g, `$${ticker}`);
  const sentiment = analyzeSentiment(text);

  return {
    id: `${ticker}-${timestamp}-${Math.floor(rng.next() * 1e9)}`,
    ticker,
    author: pick(AUTHORS, rng),
    text,
    timestamp,
    likes: Math.floor(rng.next() * 400),
    reposts: Math.floor(rng.next() * 90),
    sentiment,
  };
}

export function generateMarket(
  ticker: string,
  bias: number,
  rng: RandomSource,
  now: number
): PredictionMarket {
  const base = 0.5 + bias * 0.25;
  const probability = Math.max(0.03, Math.min(0.97, base + (rng.next() - 0.5) * 0.1));
  return {
    id: `poly-${ticker}`,
    ticker,
    question: `Will ${ticker} close higher than today's price by end of month?`,
    probability: Number(probability.toFixed(3)),
    volume: Math.floor(50_000 + rng.next() * 950_000),
    liquidity: Math.floor(10_000 + rng.next() * 300_000),
    updated: now,
  };
}

export function generatePriceHistory(
  ticker: string,
  bias: number,
  points: number,
  intervalMs: number,
  now: number,
  rng: RandomSource
): PricePoint[] {
  const history: PricePoint[] = [];
  let price = 50 + rng.next() * 400;
  const drift = bias * 0.0015;
  for (let i = points - 1; i >= 0; i--) {
    const t = now - i * intervalMs;
    const noise = (rng.next() - 0.5) * 0.02;
    price = Math.max(1, price * (1 + drift + noise));
    history.push({ timestamp: t, price: Number(price.toFixed(2)) });
  }
  return history;
}
