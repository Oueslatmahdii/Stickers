import { connection, type NextRequest } from "next/server";
import { notFound } from "@/lib/server/errors";
import { getFundamentals, getProfile, getQuote } from "@/lib/server/providers/finnhub";
import { fail, ok, parseSymbol } from "@/lib/server/respond";
import type { Snapshot } from "@/types/market";

/** GET /api/stocks/AAPL/overview — quote, profile and fundamentals for one stock. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/stocks/[symbol]/overview">) {
  await connection(); // request-time only: never prerender market data
  try {
    const symbol = parseSymbol((await ctx.params).symbol);
    if (!symbol) throw notFound("Invalid ticker symbol.");
    const [q, p, f] = await Promise.allSettled([getQuote(symbol), getProfile(symbol), getFundamentals(symbol)]);
    // Without a quote there is nothing meaningful to show.
    if (q.status === "rejected") throw q.reason;
    const data: Snapshot = {
      symbol,
      quote: q.value.value,
      profile: p.status === "fulfilled" ? p.value.value : null,
      fundamentals: f.status === "fulfilled" ? f.value.value : null,
    };
    return ok({ data, meta: { source: "Finnhub", fetchedAt: q.value.fetchedAt, stale: q.value.stale } }, 30);
  } catch (e) {
    return fail(e);
  }
}
