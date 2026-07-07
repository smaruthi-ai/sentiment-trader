import { NextRequest, NextResponse } from "next/server";
import { aggregateTicker, timeframeMs } from "@/lib/aggregate";
import { computeTradingSignal } from "@/lib/signals";
import { getMarket, getNow, getPosts, getPriceHistory, getStock } from "@/lib/store";
import { TIMEFRAMES, type StockDetail, type Timeframe } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseTimeframe(value: string | null): Timeframe {
  if (value && (TIMEFRAMES as string[]).includes(value)) return value as Timeframe;
  return "24h";
}

export async function GET(
  request: NextRequest,
  { params }: { params: { ticker: string } }
) {
  const ticker = params.ticker.toUpperCase();
  const timeframe = parseTimeframe(request.nextUrl.searchParams.get("timeframe"));

  const stock = getStock(ticker);
  const aggregate = aggregateTicker(ticker, timeframe);
  if (!stock || !aggregate) {
    return NextResponse.json({ error: "Unknown ticker" }, { status: 404 });
  }

  const signal = computeTradingSignal(ticker, timeframe, aggregate);
  const market = getMarket(ticker);

  const now = getNow();
  const windowStart = now - timeframeMs(timeframe);
  const priceHistory = getPriceHistory(ticker).filter((p) => p.timestamp >= windowStart);

  const recentPosts = getPosts(ticker)
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 25);

  const detail: StockDetail = {
    now,
    stock,
    aggregate,
    signal,
    market,
    priceHistory,
    recentPosts,
  };

  return NextResponse.json(detail);
}
