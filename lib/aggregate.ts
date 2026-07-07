import type { SeriesPoint, SocialPost, Stock, TickerAggregate, Timeframe } from "./types";
import { getNow, getPosts, getStock, getTickers } from "./store";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function timeframeMs(timeframe: Timeframe): number {
  switch (timeframe) {
    case "1h":
      return HOUR;
    case "24h":
      return DAY;
    case "7d":
      return 7 * DAY;
  }
}

const BUCKET_COUNT = 20;

function buildSeries(
  posts: SocialPost[],
  windowStart: number,
  windowEnd: number
): { sentimentTrend: SeriesPoint[]; volumeTrend: SeriesPoint[] } {
  const bucketWidth = (windowEnd - windowStart) / BUCKET_COUNT;
  const sums = new Array(BUCKET_COUNT).fill(0);
  const counts = new Array(BUCKET_COUNT).fill(0);

  for (const post of posts) {
    const idx = Math.min(
      BUCKET_COUNT - 1,
      Math.max(0, Math.floor((post.timestamp - windowStart) / bucketWidth))
    );
    sums[idx] += post.sentiment.score;
    counts[idx] += 1;
  }

  const sentimentTrend: SeriesPoint[] = [];
  const volumeTrend: SeriesPoint[] = [];
  for (let i = 0; i < BUCKET_COUNT; i++) {
    const timestamp = windowStart + bucketWidth * (i + 0.5);
    sentimentTrend.push({
      timestamp,
      value: counts[i] > 0 ? Number((sums[i] / counts[i]).toFixed(3)) : 0,
    });
    volumeTrend.push({ timestamp, value: counts[i] });
  }

  return { sentimentTrend, volumeTrend };
}

export function aggregateTicker(
  ticker: string,
  timeframe: Timeframe
): TickerAggregate | null {
  const stock = getStock(ticker);
  if (!stock) return null;

  const now = getNow();
  const windowMs = timeframeMs(timeframe);
  const windowStart = now - windowMs;
  const priorStart = windowStart - windowMs;

  const allPosts = getPosts(ticker);
  const currentPosts = allPosts.filter((p) => p.timestamp >= windowStart && p.timestamp < now);
  const priorPosts = allPosts.filter((p) => p.timestamp >= priorStart && p.timestamp < windowStart);

  const mentionVolume = currentPosts.length;
  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;
  let scoreSum = 0;
  let strengthSum = 0;

  for (const post of currentPosts) {
    if (post.sentiment.label === "positive") positiveCount++;
    else if (post.sentiment.label === "negative") negativeCount++;
    else neutralCount++;
    scoreSum += post.sentiment.score;
    strengthSum += Math.abs(post.sentiment.score) * post.sentiment.confidence;
  }

  const avgSentimentScore = mentionVolume > 0 ? scoreSum / mentionVolume : 0;
  const sentimentStrength = mentionVolume > 0 ? Math.min(1, strengthSum / mentionVolume) : 0;
  const positiveShare = mentionVolume > 0 ? positiveCount / mentionVolume : 0;

  const priorVolume = priorPosts.length;
  const momentum =
    priorVolume > 0
      ? (mentionVolume - priorVolume) / priorVolume
      : mentionVolume > 0
      ? 1
      : 0;

  const { sentimentTrend, volumeTrend } = buildSeries(currentPosts, windowStart, now);

  return {
    ticker,
    name: stock.name,
    sector: stock.sector,
    timeframe,
    mentionVolume,
    positiveCount,
    neutralCount,
    negativeCount,
    positiveShare: Number(positiveShare.toFixed(3)),
    avgSentimentScore: Number(avgSentimentScore.toFixed(3)),
    sentimentStrength: Number(sentimentStrength.toFixed(3)),
    momentum: Number(momentum.toFixed(3)),
    sentimentTrend,
    volumeTrend,
  };
}

export function aggregateAll(timeframe: Timeframe): TickerAggregate[] {
  return getTickers()
    .map((ticker) => aggregateTicker(ticker, timeframe))
    .filter((a): a is TickerAggregate => a !== null);
}

export function listStocks(): Stock[] {
  return getTickers()
    .map((t) => getStock(t))
    .filter((s): s is Stock => s !== null);
}
