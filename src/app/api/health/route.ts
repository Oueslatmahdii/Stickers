import { connection } from "next/server";

/** GET /api/health — which providers are configured (booleans only; keys are never exposed). */
export async function GET() {
  await connection();
  return Response.json(
    {
      finnhub: Boolean(process.env.FINNHUB_API_KEY),
      twelveData: Boolean(process.env.TWELVE_DATA_API_KEY),
      alphaVantage: Boolean(process.env.ALPHA_VANTAGE_API_KEY),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
