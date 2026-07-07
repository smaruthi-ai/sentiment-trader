import { NextRequest, NextResponse } from "next/server";
import { computeLeaderboard } from "@/lib/signals";
import { TIMEFRAMES, type Timeframe } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseTimeframe(value: string | null): Timeframe {
  if (value && (TIMEFRAMES as string[]).includes(value)) return value as Timeframe;
  return "24h";
}

export async function GET(request: NextRequest) {
  const timeframe = parseTimeframe(request.nextUrl.searchParams.get("timeframe"));
  const leaderboard = computeLeaderboard(timeframe);
  return NextResponse.json({ timeframe, leaderboard });
}
