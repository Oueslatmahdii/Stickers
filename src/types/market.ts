/**
 * Normalized market-data types used across the app.
 * Provider-specific payloads are converted into these shapes on the server,
 * so UI components never depend on a particular provider's format.
 * A `null` value always means "the provider did not supply this" — never zero.
 */

export interface Quote {
  symbol: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  previousClose: number | null;
  /** Unix ms of the last trade/quote the provider reported. */
  timestamp: number | null;
}

export interface CompanyProfile {
  symbol: string;
  name: string | null;
  exchange: string | null;
  industry: string | null;
  country: string | null;
  currency: string | null;
  logo: string | null;
  website: string | null;
  ipo: string | null;
  /** Market cap in USD (absolute, not millions). */
  marketCap: number | null;
  sharesOutstanding: number | null;
}

export interface Fundamentals {
  peRatio: number | null;
  eps: number | null;
  beta: number | null;
  dividendYield: number | null;
  week52High: number | null;
  week52Low: number | null;
  avgVolume10d: number | null;
  revenuePerShare: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  debtToEquity: number | null;
  priceToBook: number | null;
  priceToSales: number | null;
  currentRatio: number | null;
  revenueGrowthYoY: number | null;
  epsGrowthYoY: number | null;
}

/** One row of the watchlist table: quote + profile + key metrics. */
export interface Snapshot {
  symbol: string;
  quote: Quote | null;
  profile: CompanyProfile | null;
  fundamentals: Fundamentals | null;
}

export interface Candle {
  /** Seconds. For intraday bars this is exchange-local wall time encoded as UTC. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
}

export type Timeframe = "1D" | "5D" | "1M" | "3M" | "6M" | "1Y" | "5Y" | "MAX";

export interface CandleSeries {
  symbol: string;
  timeframe: Timeframe;
  interval: string;
  intraday: boolean;
  currency: string | null;
  exchangeTimezone: string | null;
  candles: Candle[];
  /** Start (seconds) of the requested window; earlier candles are warm-up history. */
  visibleFrom: number;
}

/** Freshness info attached to every API response. */
export interface Meta {
  source: string;
  /** Unix ms when our server fetched this from the provider. */
  fetchedAt: number;
  /** True if the provider failed and we are showing the last good copy. */
  stale: boolean;
}

export interface ApiResponse<T> {
  data: T;
  meta: Meta;
}

export interface Mover {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}

export interface MoversData {
  /** Provider-stated time of last update, as text in US/Eastern. */
  lastUpdated: string | null;
  gainers: Mover[];
  losers: Mover[];
  mostActive: Mover[];
  /** How many raw rows were removed by the quality filter, per list. */
  filtered: { gainers: number; losers: number; mostActive: number };
}

export interface MarketStatus {
  isOpen: boolean;
  /** "pre-market" | "regular" | "post-market" | null */
  session: string | null;
  holiday: string | null;
  timestamp: number | null;
}

export interface SearchResult {
  symbol: string;
  name: string;
  type: string;
}

export interface NewsItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  image: string | null;
  /** Unix ms */
  datetime: number;
}

/** Error payload returned by every /api route. */
export interface ApiErrorBody {
  error: {
    code: "MISSING_API_KEY" | "RATE_LIMITED" | "NOT_FOUND" | "BAD_REQUEST" | "UPSTREAM_ERROR";
    message: string;
    provider?: string;
    retryAfter?: number;
  };
}
