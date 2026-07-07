"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PricePoint } from "@/lib/types";

function formatTick(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

export function PriceChart({ data }: { data: PricePoint[] }) {
  const chartData = data.map((d) => ({ label: formatTick(d.timestamp), price: d.price }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <XAxis dataKey="label" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis
          domain={["auto", "auto"]}
          stroke="#475569"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(v: number) => `$${v.toFixed(0)}`}
        />
        <Tooltip
          contentStyle={{ background: "#111823", border: "1px solid #1f2a37", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#94a3b8" }}
          formatter={(value: number) => [`$${value.toFixed(2)}`, "price"]}
        />
        <Line type="monotone" dataKey="price" stroke="#a78bfa" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
