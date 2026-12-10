import "server-only";
import { cached } from "../cache";
import { missingKey, rateLimited, upstream } from "../errors";
import { getJson, num, str } from "../http";
import type { Mover, MoversData } from "@/types/market";

/**
 * Alpha Vantage (https://www.alphavantage.co/documentation/) — free tier: 25 requests/day.
 * Used only for TOP_GAINERS_LOSERS: top 20 gainers, losers and most active US tickers.
 * Without a premium `entitlement`, this endpoint returns end-of-day data.
 * We cache for 1 hour so a whole day uses at most ~24 requests.
 */
const P = "Alpha Vantage";
const HOUR = 60 * 60_000;

function key() {
  const k = process.env.ALPHA_VANTAGE_API_KEY;
  if (!k) throw missingKey(P, "ALPHA_VANTAGE_API_KEY");
  return k;
}

function parseList(v: unknown): Mover[] {
  if (!Array.isArray(v)) return [];
  const out: Mover[] = [];
  for (const r of v) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const symbol = str(o.ticker);
    const price = num(o.price);
    const change = num(o.change_amount);
    const changePercent = num(o.change_percentage);
    const volume = num(o.volume);
    if (!symbol || price == null || change == null || changePercent == null || volume == null) continue;
    out.push({ symbol, price, change, changePercent, volume });
  }
  return out;
}

/**
 * Quality filter. The raw list is dominated by warrants, units, rights and
 * sub-$1 shares with tiny volume, which are not useful for most users.
 * Nasdaq uses a 5th letter for these: W = warrant, U = unit, R = right.
 */
export function isQualityMover(m: Mover) {
  const s = m.symbol;
  if (!/^[A-Z]{1,5}(\.[A-Z])?$/.test(s)) return false; // e.g. "ABC+" or "ABC^" instruments
  if (s.length === 5 && /[WUR]$/.test(s)) return false;
  if (m.price < 1) return false;
  if (m.volume < 100_000) return false;
  return true;
}

export function getMovers() {
  return cached(
    "av:movers",
    HOUR,
    async () => {
      const raw = await getJson(P, `https://www.alphavantage.co/query?function=TOP_GAINERS_LOSERS&apikey=${key()}`);
      if (!raw || typeof raw !== "object") throw upstream(P, `${P} returned an unexpected response.`);
      const o = raw as Record<string, unknown>;
      // Alpha Vantage reports limits/errors with HTTP 200 and a text field.
      const note = str(o.Information) ?? str(o.Note) ?? str(o["Error Message"]);
      if (note) {
        if (/rate limit|requests per day|frequency/i.test(note)) throw rateLimited(P, 3600);
        throw upstream(P, `${P}: ${note}`);
      }
      const all = {
        gainers: parseList(o.top_gainers),
        losers: parseList(o.top_losers),
        mostActive: parseList(o.most_actively_traded),
      };
      if (all.gainers.length + all.losers.length + all.mostActive.length === 0) {
        throw upstream(P, `${P} returned no market movers.`);
      }
      return { lastUpdated: str(o.last_updated), ...all };
    },
    7 * 24 * HOUR,
  );
}

export function buildMovers(raw: Awaited<ReturnType<typeof getMovers>>["value"], quality: boolean): MoversData {
  const f = (list: Mover[]) => (quality ? list.filter(isQualityMover) : list);
  const gainers = f(raw.gainers);
  const losers = f(raw.losers);
  const mostActive = f(raw.mostActive);
  return {
    lastUpdated: raw.lastUpdated,
    gainers,
    losers,
    mostActive,
    filtered: {
      gainers: raw.gainers.length - gainers.length,
      losers: raw.losers.length - losers.length,
      mostActive: raw.mostActive.length - mostActive.length,
    },
  };
}
