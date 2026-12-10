import { getMarketStatus } from "@/lib/server/providers/finnhub";
import { fail, ok } from "@/lib/server/respond";
import { connection } from "next/server";

/** GET /api/market/status — US market open/closed and session (Finnhub). */
export async function GET() {
  await connection(); // request-time only: never prerender market data
  try {
    const r = await getMarketStatus();
    return ok({ data: r.value, meta: { source: "Finnhub", fetchedAt: r.fetchedAt, stale: r.stale } }, 60);
  } catch (e) {
    return fail(e);
  }
}
