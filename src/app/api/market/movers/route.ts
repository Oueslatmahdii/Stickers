import { connection, type NextRequest } from "next/server";
import { buildMovers, getMovers } from "@/lib/server/providers/alphavantage";
import { fail, ok } from "@/lib/server/respond";

/** GET /api/market/movers[?all=1] — top gainers/losers/most active (Alpha Vantage). */
export async function GET(req: NextRequest) {
  await connection(); // request-time only: never prerender market data
  try {
    const all = req.nextUrl.searchParams.get("all") === "1";
    const r = await getMovers();
    return ok(
      { data: buildMovers(r.value, !all), meta: { source: "Alpha Vantage", fetchedAt: r.fetchedAt, stale: r.stale } },
      1800,
    );
  } catch (e) {
    return fail(e);
  }
}
