# Sentiment Trader

Combines prediction-market data (Polymarket-style) with social sentiment
(X/Twitter-style) to rank stocks by positive attention and surface a
composite trading signal. Runs entirely on generated mock data by default —
no API keys required.

## Running

```bash
npm install
npm run dev
```

Open http://localhost:3000. The leaderboard ranks stocks by mention volume,
sentiment strength, and discussion momentum; click a ticker for sentiment
trend charts, mention volume, price action, the trading signal breakdown,
and a live post feed. Data refreshes every few seconds via an in-memory
simulation (`lib/store.ts`) that generates new posts, drifts prediction
market odds, and advances a mock price series.

## Architecture

- `lib/mockData.ts` — stock universe, post/market/price generators
- `lib/sentiment.ts` — finance-lexicon sentiment scorer (default) plus an
  optional Claude-backed classifier
- `lib/store.ts` — in-memory live store; ticks every 4s to simulate new
  posts, market movement, and price action
- `lib/aggregate.ts` — per-ticker, per-timeframe mention/sentiment
  aggregation and trend series
- `lib/signals.ts` — leaderboard ranking (positive mention volume × sentiment
  strength × momentum) and the trading signal composite (sentiment +
  prediction-market odds + price momentum)
- `app/api/leaderboard`, `app/api/stocks/[ticker]` — read the store/aggregates
- `app/page.tsx`, `app/stock/[ticker]/page.tsx` — dashboard UI

## Wiring in real data sources

Everything is designed to swap from mock to live without touching the UI:

1. **Sentiment analysis**: set `ANTHROPIC_API_KEY` and call
   `analyzeBatchWithClaude` (in `lib/sentiment.ts`) instead of
   `analyzeSentiment` for LLM-backed classification. Falls back to the
   lexicon scorer automatically if the key is missing or the call fails.
2. **X/Twitter posts**: replace the post generation in `lib/store.ts`'s
   `tick()`/`buildStore()` with calls to the X API (`X_BEARER_TOKEN`),
   filtering by cashtag/ticker and mapping results into the `SocialPost`
   shape.
3. **Polymarket**: replace `generateMarket()` calls with a fetch to
   `POLYMARKET_API_URL`, mapping each market's outcome probability into the
   `PredictionMarket` shape.
4. **Historical prices**: replace `generatePriceHistory()`/the price-walk in
   `tick()` with a real market data provider.

See `.env.example` for the relevant environment variables.

## Known limitations (MVP)

- State is in-memory and per-process — restarting the dev server resets all
  data (backfills 7 days of mock history on boot).
- Pinned to Next.js 13.5.x / Node 16 compatibility for this environment. One
  high-severity Next.js advisory (fixed only in the Next 16 major, which
  requires Node 18.17+) remains open — acceptable for local/dev use, but
  upgrade Next + Node before deploying this anywhere reachable over a
  network.
- This app produces informational trading signals only; it does not place
  trades.
