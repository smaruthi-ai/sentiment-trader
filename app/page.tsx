"use client";

import { useEffect, useState } from "react";
import { Leaderboard } from "@/components/Leaderboard";
import { TimeframeTabs } from "@/components/TimeframeTabs";
import type { LeaderboardEntry, Timeframe } from "@/lib/types";

const POLL_MS = 4000;

export default function HomePage() {
  const [timeframe, setTimeframe] = useState<Timeframe>("24h");
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`/api/leaderboard?timeframe=${timeframe}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setEntries(data.leaderboard);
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
  }, [timeframe]);

  return (
    <main>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">Sentiment Trader</h1>
          <p className="mt-1 text-sm text-slate-400">
            Most positively discussed stocks, ranked by mention volume, sentiment
            strength, and discussion momentum &mdash; combined with Polymarket
            odds for a trading signal.
          </p>
        </div>
        <TimeframeTabs value={timeframe} onChange={setTimeframe} />
      </header>

      {error && (
        <div className="mb-4 rounded-lg border border-negative/30 bg-negative/10 px-4 py-3 text-sm text-negative">
          {error}
        </div>
      )}

      {!entries ? (
        <div className="rounded-lg border border-border bg-panel px-4 py-8 text-center text-slate-500">
          Loading leaderboard&hellip;
        </div>
      ) : (
        <Leaderboard entries={entries} />
      )}

      <p className="mt-4 text-xs text-slate-600">
        Data shown is simulated (mock Polymarket markets and X-style posts) and
        refreshes automatically. See the README for wiring in real data
        sources.
      </p>
    </main>
  );
}
