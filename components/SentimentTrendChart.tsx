"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SeriesPoint } from "@/lib/types";

function formatTick(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

export function SentimentTrendChart({ data }: { data: SeriesPoint[] }) {
  const chartData = data.map((d) => ({ ...d, label: formatTick(d.timestamp) }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="sentimentFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.5} />
            <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis domain={[-1, 1]} stroke="#475569" fontSize={11} tickLine={false} axisLine={false} width={34} />
        <Tooltip
          contentStyle={{ background: "#111823", border: "1px solid #1f2a37", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#94a3b8" }}
          formatter={(value: number) => [value.toFixed(2), "avg sentiment"]}
        />
        <Area type="monotone" dataKey="value" stroke="#16a34a" strokeWidth={2} fill="url(#sentimentFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
