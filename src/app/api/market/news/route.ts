import { getMarketNews } from "@/lib/server/providers/finnhub";
import { fail, ok } from "@/lib/server/respond";
import { connection } from "next/server";

/** GET /api/market/news — general market headlines (Finnhub). */
export async function GET() {
  await connection(); // request-time only: never prerender market data
  try {
    const r = await getMarketNews();
    return ok({ data: r.value, meta: { source: "Finnhub", fetchedAt: r.fetchedAt, stale: r.stale } }, 900);
  } catch (e) {
    return fail(e);
  }
}
