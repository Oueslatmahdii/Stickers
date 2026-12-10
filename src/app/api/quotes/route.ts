import { connection, type NextRequest } from "next/server";
import { getQuote } from "@/lib/server/providers/finnhub";
import { fail, ok } from "@/lib/server/respond";
import { parseSymbolList, settleAll } from "@/lib/server/symbols";
import type { Quote } from "@/types/market";

/** GET /api/quotes?symbols=SPY,QQQ — latest quotes (Finnhub). */
export async function GET(req: NextRequest) {
  await connection(); // request-time only: never prerender market data
  try {
    const symbols = parseSymbolList(req.nextUrl.searchParams.get("symbols"), 30);
    const results = await settleAll(symbols, getQuote);
    const data: Record<string, Quote | null> = {};
    let fetchedAt = Date.now();
    let stale = false;
    symbols.forEach((s, i) => {
      const r = results[i];
      data[s] = r?.value ?? null;
      if (r) {
        fetchedAt = Math.min(fetchedAt, r.fetchedAt);
        stale ||= r.stale;
      }
    });
    return ok({ data, meta: { source: "Finnhub", fetchedAt, stale } }, 30);
  } catch (e) {
    return fail(e);
  }
}
