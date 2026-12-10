import "server-only";
import { cached } from "../cache";
import { ApiError, missingKey, notFound, rateLimited, upstream } from "../errors";
import { getJson, num, str } from "../http";
import { RateLimiter } from "../rate-limiter";
import type { Candle, CandleSeries, Timeframe } from "@/types/market";

/**
 * Twelve Data (https://twelvedata.com/docs) — free "Basic" plan:
 * 8 API credits/minute, 800/day, US market. One credit per symbol per request.
 * Used for: historical OHLCV (charts + technical indicators).
 */
const P = "Twelve Data";
const BASE = "https://api.twelvedata.com";
const limiter = new RateLimiter(P, 7, 60_000, 12_000);

const MIN = 60_000;

interface TfConfig {
  interval: string;
  outputsize: number;
  ttl: number;
  intraday: boolean;
}

/**
 * Each request costs 1 credit regardless of `outputsize`, so we fetch extra
 * history beyond the visible window. It gives indicators (e.g. SMA 200) a
 * proper warm-up and lets users pan back in time without another request.
 */
const TIMEFRAMES: Record<Timeframe, TfConfig> = {
  "1D": { interval: "5min", outputsize: 400, ttl: 5 * MIN, intraday: true },
  "5D": { interval: "30min", outputsize: 300, ttl: 10 * MIN, intraday: true },
  "1M": { interval: "1day", outputsize: 260, ttl: 60 * MIN, intraday: false },
  "3M": { interval: "1day", outputsize: 320, ttl: 60 * MIN, intraday: false },
  "6M": { interval: "1day", outputsize: 380, ttl: 60 * MIN, intraday: false },
  "1Y": { interval: "1day", outputsize: 520, ttl: 60 * MIN, intraday: false },
  "5Y": { interval: "1week", outputsize: 520, ttl: 6 * 60 * MIN, intraday: false },
  MAX: { interval: "1month", outputsize: 5000, ttl: 12 * 60 * MIN, intraday: false },
};

export const TIMEFRAME_KEYS = Object.keys(TIMEFRAMES) as Timeframe[];

function key() {
  const k = process.env.TWELVE_DATA_API_KEY;
  if (!k) throw missingKey(P, "TWELVE_DATA_API_KEY");
  return k;
}

/** "2026-11-09 15:55:00" (exchange-local) → seconds, encoded as if UTC so charts show exchange time. */
function toTime(dt: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(dt);
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0", s = "0"] = m;
  return Date.UTC(+y, +mo - 1, +d, +h, +mi, +s) / 1000;
}

function dayOf(sec: number) {
  return new Date(sec * 1000).toISOString().slice(0, 10);
}

/** Start of the window the user asked for (the rest is warm-up history). */
function visibleFrom(tf: Timeframe, candles: Candle[]): number {
  if (candles.length === 0) return 0;
  const last = candles[candles.length - 1].time;
  if (tf === "1D" || tf === "5D") {
    const wanted = tf === "1D" ? 1 : 5;
    const days: string[] = [];
    for (let i = candles.length - 1; i >= 0; i--) {
      const d = dayOf(candles[i].time);
      if (days[days.length - 1] !== d) {
        if (days.length === wanted) return candles[i + 1].time;
        days.push(d);
      }
    }
    return candles[0].time;
  }
  if (tf === "MAX") return candles[0].time;
  const d = new Date(last * 1000);
  const months = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12, "5Y": 60 }[tf];
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.getTime() / 1000;
}

export function getCandles(symbol: string, tf: Timeframe) {
  const cfg = TIMEFRAMES[tf];
  return cached(`td:ts:${symbol}:${tf}`, cfg.ttl, async () => {
    const qs = new URLSearchParams({
      symbol,
      interval: cfg.interval,
      outputsize: String(cfg.outputsize),
      order: "asc",
      apikey: key(),
    });
    const raw = await limiter.schedule(() => getJson(P, `${BASE}/time_series?${qs}`, 15_000));
    if (!raw || typeof raw !== "object") throw upstream(P, `${P} returned an unexpected response.`);
    const o = raw as Record<string, unknown>;

    if (o.status === "error") {
      const code = num(o.code);
      const msg = str(o.message) ?? "Unknown error";
      if (code === 429) throw rateLimited(P, 60);
      if (code === 400 || code === 404) throw notFound(`No price history for ${symbol}.`, P);
      if (code === 401 || code === 403) {
        throw new ApiError("UPSTREAM_ERROR", `${P}: ${msg}`, 502, P);
      }
      throw upstream(P, `${P}: ${msg}`);
    }

    const meta = (o.meta ?? {}) as Record<string, unknown>;
    const values = Array.isArray(o.values) ? o.values : [];
    const candles: Candle[] = [];
    for (const v of values) {
      if (!v || typeof v !== "object") continue;
      const r = v as Record<string, unknown>;
      const time = typeof r.datetime === "string" ? toTime(r.datetime) : null;
      const open = num(r.open), high = num(r.high), low = num(r.low), close = num(r.close);
      if (time == null || open == null || high == null || low == null || close == null) continue;
      candles.push({ time, open, high, low, close, volume: num(r.volume) });
    }
    candles.sort((a, b) => a.time - b.time);
    // Drop duplicate timestamps (charts require strictly ascending time).
    const unique = candles.filter((c, i) => i === 0 || c.time !== candles[i - 1].time);
    if (unique.length === 0) throw notFound(`No price history for ${symbol}.`, P);

    const series: CandleSeries = {
      symbol,
      timeframe: tf,
      interval: cfg.interval,
      intraday: cfg.intraday,
      currency: str(meta.currency),
      exchangeTimezone: str(meta.exchange_timezone),
      candles: unique,
      visibleFrom: visibleFrom(tf, unique),
    };
    return series;
  });
}

export function ttlFor(tf: Timeframe) {
  return TIMEFRAMES[tf].ttl;
}
