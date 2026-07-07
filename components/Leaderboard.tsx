"use client";

import Link from "next/link";
import { formatCompactNumber, formatPercent, formatSigned } from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/types";
import { RecommendationBadge } from "./RecommendationBadge";
import { SignedScoreBar } from "./SentimentShareBar";

export function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-panel text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Stock</th>
            <th className="px-4 py-3 text-right">Mentions</th>
            <th className="px-4 py-3 text-right">Positive</th>
            <th className="px-4 py-3 text-right">Momentum</th>
            <th className="px-4 py-3">Sentiment</th>
            <th className="px-4 py-3 text-right">Polymarket</th>
            <th className="px-4 py-3">Signal</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr
              key={e.ticker}
              className="border-t border-border hover:bg-panel/60"
            >
              <td className="px-4 py-3 text-slate-500">{e.rank}</td>
              <td className="px-4 py-3">
                <Link href={`/stock/${e.ticker}`} className="group">
                  <div className="font-semibold text-slate-100 group-hover:underline">
                    ${e.ticker}
                  </div>
                  <div className="text-xs text-slate-500">{e.name}</div>
                </Link>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatCompactNumber(e.mentionVolume)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-positive">
                {formatPercent(e.positiveShare)}
              </td>
              <td
                className={`px-4 py-3 text-right tabular-nums ${
                  e.momentum >= 0 ? "text-positive" : "text-negative"
                }`}
              >
                {formatSigned(e.momentum * 100, 0)}%
              </td>
              <td className="px-4 py-3">
                <div className="w-28">
                  <SignedScoreBar value={e.avgSentimentScore} />
                </div>
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-slate-300">
                {e.predictionMarketProbability !== null
                  ? formatPercent(e.predictionMarketProbability)
                  : "—"}
              </td>
              <td className="px-4 py-3">
                <RecommendationBadge value={e.recommendation} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
