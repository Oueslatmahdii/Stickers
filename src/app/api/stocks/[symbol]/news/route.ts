import { connection, type NextRequest } from "next/server";
import { notFound } from "@/lib/server/errors";
import { getCompanyNews } from "@/lib/server/providers/finnhub";
import { fail, ok, parseSymbol } from "@/lib/server/respond";

/** GET /api/stocks/AAPL/news — company news from the last 14 days (Finnhub). */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/stocks/[symbol]/news">) {
  await connection(); // request-time only: never prerender market data
  try {
    const symbol = parseSymbol((await ctx.params).symbol);
    if (!symbol) throw notFound("Invalid ticker symbol.");
    const r = await getCompanyNews(symbol);
    return ok({ data: r.value, meta: { source: "Finnhub", fetchedAt: r.fetchedAt, stale: r.stale } }, 900);
  } catch (e) {
    return fail(e);
  }
}
