"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PostFeed } from "@/components/PostFeed";
import { PredictionMarketCard } from "@/components/PredictionMarketCard";
import { PriceChart } from "@/components/PriceChart";
import { SentimentShareBar } from "@/components/SentimentShareBar";
import { SentimentTrendChart } from "@/components/SentimentTrendChart";
import { SignalPanel } from "@/components/SignalPanel";
import { TimeframeTabs } from "@/components/TimeframeTabs";
import { VolumeChart } from "@/components/VolumeChart";
import { formatCompactNumber, formatSigned } from "@/lib/format";
import type { StockDetail, Timeframe } from "@/lib/types";

const POLL_MS = 4000;

export default function StockDetailPage() {
  const params = useParams<{ ticker: string }>();
  const ticker = (params.ticker ?? "").toUpperCase();

  const [timeframe, setTimeframe] = useState<Timeframe>("24h");
  const [detail, setDetail] = useState<StockDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker) return;
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`/api/stocks/${ticker}?timeframe=${timeframe}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Unknown ticker: ${ticker}`);
        const data = await res.json();
        if (!cancelled) {
          setDetail(data);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      }
    }

    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [ticker, timeframe]);

  return (
    <main>
      <Link href="/" className="text-sm text-slate-400 hover:text-slate-200">
        &larr; Back to leaderboard
      </Link>

      {error && (
        <div className="mt-4 rounded-lg border border-negative/30 bg-negative/10 px-4 py-3 text-sm text-negative">
          {error}
        </div>
      )}

      {!detail ? (
        <div className="mt-4 rounded-lg border border-border bg-panel px-4 py-8 text-center text-slate-500">
          Loading&hellip;
        </div>
      ) : (
        <>
          <header className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-50">
                ${detail.stock.ticker}
              </h1>
              <p className="text-sm text-slate-400">
                {detail.stock.name} &middot; {detail.stock.sector}
              </p>
            </div>
            <TimeframeTabs value={timeframe} onChange={setTimeframe} />
          </header>

          <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat
              label="Mentions"
              value={formatCompactNumber(detail.aggregate.mentionVolume)}
            />
            <Stat
              label="Discussion momentum"
              value={`${formatSigned(detail.aggregate.momentum * 100, 0)}%`}
              positive={detail.aggregate.momentum >= 0}
            />
            <Stat
              label="Avg sentiment"
              value={formatSigned(detail.aggregate.avgSentimentScore)}
              positive={detail.aggregate.avgSentimentScore >= 0}
            />
          </section>

          <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SignalPanel signal={detail.signal} />
            <PredictionMarketCard market={detail.market} />
          </section>

          <section className="mb-2">
            <div className="mb-2 text-sm text-slate-500">
              Sentiment mix ({detail.aggregate.positiveCount} positive /{" "}
              {detail.aggregate.neutralCount} neutral / {detail.aggregate.negativeCount}{" "}
              negative)
            </div>
            <SentimentShareBar
              positive={detail.aggregate.positiveCount}
              neutral={detail.aggregate.neutralCount}
              negative={detail.aggregate.negativeCount}
            />
          </section>

          <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <ChartCard title="Sentiment trend">
              <SentimentTrendChart data={detail.aggregate.sentimentTrend} />
            </ChartCard>
            <ChartCard title="Mention volume">
              <VolumeChart data={detail.aggregate.volumeTrend} />
            </ChartCard>
            <ChartCard title="Price">
              <PriceChart data={detail.priceHistory} />
            </ChartCard>
          </section>

          <section className="mt-6">
            <h3 className="mb-2 text-sm font-semibold text-slate-300">Recent posts</h3>
            <PostFeed posts={detail.recentPosts} now={detail.now} />
          </section>
        </>
      )}
    </main>
  );
}

function Stat({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  const color =
    positive === undefined ? "text-slate-100" : positive ? "text-positive" : "text-negative";
  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-panel p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-300">{title}</h3>
      {children}
    </div>
  );
}
