import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { tradingViewAdapter } from "@/lib/market-data";
import { strategyExecutionRunner } from "@/lib/strategy-execution";
import { getStrategyRR } from "@/lib/chart-groups";

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Sign in required to stream live strategy charts and execution signals.",
          code: "UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const count = Math.min(Math.max(parseInt(searchParams.get("count") || "5000", 10) || 5000, 100), 5500);
    const timeframe = searchParams.get("timeframe") || "15";

    const strategies = await db.getStrategies({ type: "Pine Script", includeDrafts: false });
    if (strategies.length === 0) {
      return NextResponse.json({
        success: true,
        candles: [],
        strategies: {},
      });
    }

    // Fetch authoritative XAUUSD bars ONCE for all strategies
    const candles = await tradingViewAdapter.getHistoricalBars("XAUUSD", timeframe, count);
    if (!candles || candles.length === 0) {
      return NextResponse.json(
        { success: false, error: "Market candle feed returned empty bars" },
        { status: 503 }
      );
    }

    const strategyResults: Record<string, { rrRatio: "1:1" | "1:2"; tradeBoxes: unknown[] }> = {};
    for (const s of strategies) {
      try {
        const contract = strategyExecutionRunner.execute(s, candles);
        strategyResults[s.id] = {
          rrRatio: getStrategyRR(s),
          tradeBoxes: contract.tradeBoxes || [],
        };
      } catch (err) {
        console.warn(`[chart/all/series] Failed executing ${s.id}:`, err);
        strategyResults[s.id] = {
          rrRatio: getStrategyRR(s),
          tradeBoxes: [],
        };
      }
    }

    return NextResponse.json({
      success: true,
      candles,
      strategies: strategyResults,
    });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("GET /api/chart/all/series error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load combined chart series" },
      { status: 500 }
    );
  }
}
