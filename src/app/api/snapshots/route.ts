import { connection, type NextRequest } from "next/server";
import { getFundamentals, getProfile, getQuote } from "@/lib/server/providers/finnhub";
import { fail, ok } from "@/lib/server/respond";
import { parseSymbolList, settleAll } from "@/lib/server/symbols";
import type { Snapshot } from "@/types/market";

/**
 * GET /api/snapshots?symbols=AAPL,MSFT
 * Quote + profile + key metrics per symbol, for the watchlist table.
 * Profiles (24h) and metrics (6h) are cached long, so after the first load
 * each refresh costs only one Finnhub call per symbol.
 */
export async function GET(req: NextRequest) {
  await connection(); // request-time only: never prerender market data
  try {
    const symbols = parseSymbolList(req.nextUrl.searchParams.get("symbols"), 40);
    let fetchedAt = Date.now();
    let stale = false;
    const results = await settleAll(symbols, async (symbol): Promise<Snapshot> => {
      const [q, p, f] = await Promise.allSettled([getQuote(symbol), getProfile(symbol), getFundamentals(symbol)]);
      if (q.status === "rejected" && p.status === "rejected") throw q.reason;
      if (q.status === "fulfilled") {
        fetchedAt = Math.min(fetchedAt, q.value.fetchedAt);
        stale ||= q.value.stale;
      }
      return {
        symbol,
        quote: q.status === "fulfilled" ? q.value.value : null,
        profile: p.status === "fulfilled" ? p.value.value : null,
        fundamentals: f.status === "fulfilled" ? f.value.value : null,
      };
    });
    const data = symbols.map((symbol, i) => results[i] ?? { symbol, quote: null, profile: null, fundamentals: null });
    return ok({ data, meta: { source: "Finnhub", fetchedAt, stale } }, 30);
  } catch (e) {
    return fail(e);
  }
}
