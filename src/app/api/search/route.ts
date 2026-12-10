import { connection, type NextRequest } from "next/server";
import { badRequest } from "@/lib/server/errors";
import { searchSymbols } from "@/lib/server/providers/finnhub";
import { fail, ok } from "@/lib/server/respond";

/** GET /api/search?q=apple — ticker / company search, US listings only (Finnhub). */
export async function GET(req: NextRequest) {
  await connection(); // request-time only: never prerender market data
  try {
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
    if (q.length < 1 || q.length > 40) throw badRequest("Query must be 1–40 characters.");
    const r = await searchSymbols(q);
    return ok({ data: r.value, meta: { source: "Finnhub", fetchedAt: r.fetchedAt, stale: r.stale } }, 3600);
  } catch (e) {
    return fail(e);
  }
}
