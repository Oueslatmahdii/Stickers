import "server-only";
import { cached } from "../cache";
import { missingKey, notFound, upstream } from "../errors";
import { getJson, num, str } from "../http";
import { RateLimiter } from "../rate-limiter";
import type {
  CompanyProfile,
  Fundamentals,
  MarketStatus,
  NewsItem,
  Quote,
  SearchResult,
} from "@/types/market";

/**
 * Finnhub (https://finnhub.io/docs/api) — free tier: ~60 calls/minute.
 * Used for: quotes, company profile, basic financials, symbol search, news, market status.
 * Not used for: historical candles (premium on Finnhub).
 */
const P = "Finnhub";
const BASE = "https://finnhub.io/api/v1";
// Stay below the 60/min free limit to leave headroom.
const limiter = new RateLimiter(P, 55, 60_000, 8_000);

const MIN = 60_000;
const HOUR = 60 * MIN;

function key() {
  const k = process.env.FINNHUB_API_KEY;
  if (!k) throw missingKey(P, "FINNHUB_API_KEY");
  return k;
}

function call(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ ...params, token: key() });
  return limiter.schedule(() => getJson(P, `${BASE}${path}?${qs}`));
}

function asObject(v: unknown): Record<string, unknown> {
  if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  throw upstream(P, `${P} returned an unexpected response.`);
}

function checkError(o: Record<string, unknown>) {
  if (typeof o.error === "string") throw upstream(P, `${P}: ${o.error}`);
}

// ---------- Quote ----------

export function getQuote(symbol: string) {
  return cached(`fh:quote:${symbol}`, MIN, async () => {
    const o = asObject(await call("/quote", { symbol }));
    checkError(o);
    // Finnhub answers unknown symbols with all zeros and t=0.
    const t = num(o.t);
    if (!t) throw notFound(`No quote available for ${symbol}.`, P);
    const q: Quote = {
      symbol,
      price: num(o.c),
      change: num(o.d),
      changePercent: num(o.dp),
      open: num(o.o),
      high: num(o.h),
      low: num(o.l),
      previousClose: num(o.pc),
      timestamp: t * 1000,
    };
    return q;
  });
}

// ---------- Company profile ----------

export function getProfile(symbol: string) {
  return cached(`fh:profile:${symbol}`, 24 * HOUR, async () => {
    const o = asObject(await call("/stock/profile2", { symbol }));
    checkError(o);
    if (!str(o.ticker) && !str(o.name)) return null; // ETFs and some tickers have no profile
    const mc = num(o.marketCapitalization); // millions
    const so = num(o.shareOutstanding); // millions
    const p: CompanyProfile = {
      symbol,
      name: str(o.name),
      exchange: str(o.exchange),
      industry: str(o.finnhubIndustry),
      country: str(o.country),
      currency: str(o.currency),
      logo: str(o.logo),
      website: str(o.weburl),
      ipo: str(o.ipo),
      marketCap: mc != null ? mc * 1e6 : null,
      sharesOutstanding: so != null ? so * 1e6 : null,
    };
    return p;
  });
}

// ---------- Basic financials ----------

export function getFundamentals(symbol: string) {
  return cached(`fh:metric:${symbol}`, 6 * HOUR, async () => {
    const o = asObject(await call("/stock/metric", { symbol, metric: "all" }));
    checkError(o);
    const m = o.metric && typeof o.metric === "object" ? (o.metric as Record<string, unknown>) : null;
    if (!m || Object.keys(m).length === 0) return null;
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        const v = num(m[k]);
        if (v != null) return v;
      }
      return null;
    };
    const avgVolM = pick("10DayAverageTradingVolume"); // millions of shares
    const f: Fundamentals = {
      peRatio: pick("peTTM", "peBasicExclExtraTTM", "peNormalizedAnnual"),
      eps: pick("epsTTM", "epsBasicExclExtraItemsTTM", "epsAnnual"),
      beta: pick("beta"),
      dividendYield: pick("currentDividendYieldTTM", "dividendYieldIndicatedAnnual"),
      week52High: pick("52WeekHigh"),
      week52Low: pick("52WeekLow"),
      avgVolume10d: avgVolM != null ? avgVolM * 1e6 : null,
      revenuePerShare: pick("revenuePerShareTTM"),
      grossMargin: pick("grossMarginTTM", "grossMarginAnnual"),
      operatingMargin: pick("operatingMarginTTM", "operatingMarginAnnual"),
      netMargin: pick("netProfitMarginTTM", "netProfitMarginAnnual"),
      roe: pick("roeTTM", "roeRfy"),
      debtToEquity: pick("totalDebt/totalEquityQuarterly", "totalDebt/totalEquityAnnual"),
      priceToBook: pick("pbQuarterly", "pbAnnual"),
      priceToSales: pick("psTTM", "psAnnual"),
      currentRatio: pick("currentRatioQuarterly", "currentRatioAnnual"),
      revenueGrowthYoY: pick("revenueGrowthTTMYoy", "revenueGrowthQuarterlyYoy"),
      epsGrowthYoY: pick("epsGrowthTTMYoy", "epsGrowthQuarterlyYoy"),
    };
    return f;
  });
}

// ---------- Search ----------

const ALLOWED_TYPES = new Set(["Common Stock", "ETP", "ADR", "REIT", "ETF"]);

export function searchSymbols(q: string) {
  return cached(`fh:search:${q.toLowerCase()}`, 24 * HOUR, async () => {
    const o = asObject(await call("/search", { q, exchange: "US" }));
    checkError(o);
    const rows = Array.isArray(o.result) ? o.result : [];
    const out: SearchResult[] = [];
    for (const r of rows) {
      if (!r || typeof r !== "object") continue;
      const row = r as Record<string, unknown>;
      const symbol = str(row.symbol);
      const type = str(row.type) ?? "";
      // Plain US tickers, plus class shares like BRK.B (skips foreign listings like "AAPL.MX").
      if (!symbol || !/^[A-Z]{1,6}(\.[A-Z])?$/.test(symbol)) continue;
      if (type && !ALLOWED_TYPES.has(type)) continue;
      out.push({ symbol, name: str(row.description) ?? symbol, type: type || "Stock" });
    }
    return out.slice(0, 12);
  });
}

// ---------- News ----------

function mapNews(v: unknown): NewsItem[] {
  if (!Array.isArray(v)) throw upstream(P, `${P} returned unexpected news data.`);
  const out: NewsItem[] = [];
  const seen = new Set<string>();
  for (const r of v) {
    if (!r || typeof r !== "object") continue;
    const n = r as Record<string, unknown>;
    const url = str(n.url);
    const headline = str(n.headline);
    const dt = num(n.datetime);
    if (!url || !headline || !dt || seen.has(headline)) continue;
    seen.add(headline);
    out.push({
      id: String(n.id ?? url),
      headline,
      summary: str(n.summary) ?? "",
      source: str(n.source) ?? "Unknown source",
      url,
      image: str(n.image),
      datetime: dt * 1000,
    });
  }
  return out.sort((a, b) => b.datetime - a.datetime);
}

export function getCompanyNews(symbol: string) {
  return cached(`fh:news:${symbol}`, 30 * MIN, async () => {
    const to = new Date();
    const from = new Date(to.getTime() - 14 * 24 * HOUR);
    const d = (x: Date) => x.toISOString().slice(0, 10);
    return mapNews(await call("/company-news", { symbol, from: d(from), to: d(to) })).slice(0, 20);
  });
}

export function getMarketNews() {
  return cached(`fh:news:general`, 30 * MIN, async () => {
    return mapNews(await call("/news", { category: "general" })).slice(0, 12);
  });
}

// ---------- Market status ----------

export function getMarketStatus() {
  return cached(`fh:status`, MIN, async () => {
    const o = asObject(await call("/stock/market-status", { exchange: "US" }));
    checkError(o);
    if (typeof o.isOpen !== "boolean") throw upstream(P, `${P} returned unexpected market status.`);
    const s: MarketStatus = {
      isOpen: o.isOpen,
      session: str(o.session),
      holiday: str(o.holiday),
      timestamp: num(o.t) != null ? num(o.t)! * 1000 : null,
    };
    return s;
  });
}
