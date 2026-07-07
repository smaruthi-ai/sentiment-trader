import {
  STOCK_UNIVERSE,
  createRng,
  generateMarket,
  generatePost,
  initialBiasFor,
  type RandomSource,
} from "./mockData";
import type { PredictionMarket, PricePoint, SocialPost } from "./types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const HISTORY_WINDOW = 7 * DAY;
const PRICE_STEP = 5 * 60 * 1000; // one price bar per 5 simulated minutes
const MAX_PRICE_POINTS = Math.ceil(HISTORY_WINDOW / PRICE_STEP) + 10;

const TICK_REAL_MS = 4000; // real wall-clock ms between simulation ticks
const TICK_SIMULATED_STEP = 5 * 60 * 1000; // 5 simulated minutes per tick

const POPULARITY: Record<string, number> = {
  TSLA: 3.2, NVDA: 3.0, GME: 2.6, PLTR: 2.2, AAPL: 2.4, AMD: 1.8,
  COIN: 1.6, META: 1.7, AMZN: 1.6, MSFT: 1.5, GOOGL: 1.4, NFLX: 1.2,
  SOFI: 1.1, RIVN: 1.3, BA: 1.4,
};

interface TickerState {
  bias: number;
  posts: SocialPost[];
  priceHistory: PricePoint[];
  market: PredictionMarket;
}

interface Store {
  simulatedNow: number;
  rng: RandomSource;
  tickers: Map<string, TickerState>;
  timer: ReturnType<typeof setInterval> | null;
}

function buildStore(): Store {
  const rng = createRng(42);
  const now = Date.now();
  const tickers = new Map<string, TickerState>();

  for (const stock of STOCK_UNIVERSE) {
    const bias = initialBiasFor(stock.ticker, rng);
    const popularity = POPULARITY[stock.ticker] ?? 1.5;

    // Backfill 7 days of posts at ~popularity posts/hour on average.
    const posts: SocialPost[] = [];
    for (let t = now - HISTORY_WINDOW; t < now; t += HOUR) {
      const count = Math.max(0, Math.round(popularity * (0.5 + rng.next())));
      for (let i = 0; i < count; i++) {
        const jitter = Math.floor(rng.next() * HOUR);
        posts.push(generatePost(stock.ticker, t + jitter, bias, rng));
      }
    }
    posts.sort((a, b) => a.timestamp - b.timestamp);

    // Backfill price history at 5-minute bars for 7 days.
    const priceHistory: PricePoint[] = [];
    let price = 50 + rng.next() * 400;
    const drift = bias * 0.0006;
    for (let t = now - HISTORY_WINDOW; t <= now; t += PRICE_STEP) {
      const noise = (rng.next() - 0.5) * 0.015;
      price = Math.max(1, price * (1 + drift + noise));
      priceHistory.push({ timestamp: t, price: Number(price.toFixed(2)) });
    }

    const market = generateMarket(stock.ticker, bias, rng, now);

    tickers.set(stock.ticker, { bias, posts, priceHistory, market });
  }

  return { simulatedNow: now, rng, tickers, timer: null };
}

function tick(store: Store) {
  store.simulatedNow += TICK_SIMULATED_STEP;

  for (const stock of STOCK_UNIVERSE) {
    const state = store.tickers.get(stock.ticker);
    if (!state) continue;
    const popularity = POPULARITY[stock.ticker] ?? 1.5;

    // Slowly drift the narrative bias to simulate shifting momentum.
    state.bias = Math.max(
      -1,
      Math.min(1, state.bias + (store.rng.next() - 0.5) * 0.05)
    );

    // New posts for this step (5 simulated minutes).
    const expected = popularity * (TICK_SIMULATED_STEP / HOUR);
    const count = Math.max(
      0,
      Math.round(expected * (0.4 + store.rng.next() * 1.2))
    );
    for (let i = 0; i < count; i++) {
      const jitter = Math.floor(store.rng.next() * TICK_SIMULATED_STEP);
      state.posts.push(
        generatePost(
          stock.ticker,
          store.simulatedNow - TICK_SIMULATED_STEP + jitter,
          state.bias,
          store.rng
        )
      );
    }

    // Drop posts older than the retention window.
    const cutoff = store.simulatedNow - HISTORY_WINDOW;
    while (state.posts.length && state.posts[0].timestamp < cutoff) {
      state.posts.shift();
    }

    // Advance price one bar via a biased random walk.
    const last = state.priceHistory[state.priceHistory.length - 1];
    const noise = (store.rng.next() - 0.5) * 0.015;
    const nextPrice = Math.max(
      1,
      last.price * (1 + state.bias * 0.0006 + noise)
    );
    state.priceHistory.push({
      timestamp: store.simulatedNow,
      price: Number(nextPrice.toFixed(2)),
    });
    if (state.priceHistory.length > MAX_PRICE_POINTS) {
      state.priceHistory.shift();
    }

    // Nudge the prediction market toward the current bias rather than
    // regenerating it wholesale, so it moves smoothly tick to tick.
    const target = Math.max(
      0.03,
      Math.min(0.97, 0.5 + state.bias * 0.25)
    );
    const nextProbability =
      state.market.probability + (target - state.market.probability) * 0.15;
    state.market = {
      ...state.market,
      probability: Number(nextProbability.toFixed(3)),
      volume: state.market.volume + Math.floor(store.rng.next() * 5000),
      updated: store.simulatedNow,
    };
  }
}

function getGlobalStore(): Store {
  const g = globalThis as unknown as { __sentimentTraderStore?: Store };
  if (!g.__sentimentTraderStore) {
    const store = buildStore();
    store.timer = setInterval(() => tick(store), TICK_REAL_MS);
    if (store.timer && typeof store.timer.unref === "function") {
      store.timer.unref();
    }
    g.__sentimentTraderStore = store;
  }
  return g.__sentimentTraderStore;
}

export function getNow(): number {
  return getGlobalStore().simulatedNow;
}

export function getTickers(): string[] {
  return STOCK_UNIVERSE.map((s) => s.ticker);
}

export function getStock(ticker: string) {
  return STOCK_UNIVERSE.find((s) => s.ticker === ticker) ?? null;
}

export function getPosts(ticker: string): SocialPost[] {
  return getGlobalStore().tickers.get(ticker)?.posts ?? [];
}

export function getMarket(ticker: string): PredictionMarket | null {
  return getGlobalStore().tickers.get(ticker)?.market ?? null;
}

export function getPriceHistory(ticker: string): PricePoint[] {
  return getGlobalStore().tickers.get(ticker)?.priceHistory ?? [];
}
