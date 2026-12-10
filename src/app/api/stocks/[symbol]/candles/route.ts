import { connection, type NextRequest } from "next/server";
import { badRequest, notFound } from "@/lib/server/errors";
import { getCandles, TIMEFRAME_KEYS, ttlFor } from "@/lib/server/providers/twelvedata";
import { fail, ok, parseSymbol } from "@/lib/server/respond";
import type { Timeframe } from "@/types/market";

/** GET /api/stocks/AAPL/candles?tf=1M — historical OHLCV (Twelve Data). */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/stocks/[symbol]/candles">) {
  await connection(); // request-time only: never prerender market data
  try {
    const symbol = parseSymbol((await ctx.params).symbol);
    if (!symbol) throw notFound("Invalid ticker symbol.");
    const tf = (req.nextUrl.searchParams.get("tf") ?? "1M") as Timeframe;
    if (!TIMEFRAME_KEYS.includes(tf)) throw badRequest(`Unknown timeframe "${tf}".`);
    const r = await getCandles(symbol, tf);
    return ok({ data: r.value, meta: { source: "Twelve Data", fetchedAt: r.fetchedAt, stale: r.stale } }, Math.round(ttlFor(tf) / 1000));
  } catch (e) {
    return fail(e);
  }
}
