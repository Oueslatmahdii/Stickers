import type { Snapshot } from "@/types/market";
import type { WatchlistItem } from "@/lib/storage/watchlist";

/** Flat row used by the watchlist table (one per saved ticker). */
export interface WatchRow {
  order: number;
  symbol: string;
  name: string | null;
  logo: string | null;
  exchange: string | null;
  industry: string | null;
  currency: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  prevClose: number | null;
  marketCap: number | null;
  pe: number | null;
  eps: number | null;
  beta: number | null;
  dividendYield: number | null;
  avgVolume: number | null;
  week52High: number | null;
  week52Low: number | null;
  updated: number | null;
  /** True while the first request for this ticker is in flight. */
  loading: boolean;
  /** True if the provider returned nothing for this ticker. */
  missing: boolean;
}

export function buildRows(items: WatchlistItem[], snaps: Snapshot[] | undefined, loading: boolean): WatchRow[] {
  const by = new Map(snaps?.map((s) => [s.symbol, s]));
  return items.map((item, order) => {
    const s = by.get(item.symbol);
    const q = s?.quote;
    const p = s?.profile;
    const f = s?.fundamentals;
    return {
      order,
      symbol: item.symbol,
      name: p?.name ?? item.name ?? null,
      logo: p?.logo ?? null,
      exchange: p?.exchange ?? null,
      industry: p?.industry ?? null,
      currency: p?.currency ?? "USD",
      price: q?.price ?? null,
      change: q?.change ?? null,
      changePercent: q?.changePercent ?? null,
      open: q?.open ?? null,
      high: q?.high ?? null,
      low: q?.low ?? null,
      prevClose: q?.previousClose ?? null,
      marketCap: p?.marketCap ?? null,
      pe: f?.peRatio ?? null,
      eps: f?.eps ?? null,
      beta: f?.beta ?? null,
      dividendYield: f?.dividendYield ?? null,
      avgVolume: f?.avgVolume10d ?? null,
      week52High: f?.week52High ?? null,
      week52Low: f?.week52Low ?? null,
      updated: q?.timestamp ?? null,
      loading: loading && !s,
      missing: !loading && (!s || (!q && !p)),
    };
  });
}

// ---------- Filters ----------

export type QuickFilter = "all" | "gainers" | "losers" | "movers" | "near-high" | "near-low";

export const QUICK_FILTERS: { value: QuickFilter; label: string; title: string }[] = [
  { value: "all", label: "All", title: "Show every saved ticker" },
  { value: "gainers", label: "Gainers", title: "Up today" },
  { value: "losers", label: "Losers", title: "Down today" },
  { value: "movers", label: "Big movers", title: "Moved 2% or more today, either way" },
  { value: "near-high", label: "Near 52W high", title: "Within 5% of the 52-week high" },
  { value: "near-low", label: "Near 52W low", title: "Within 5% of the 52-week low" },
];

export const CAP_BUCKETS = [
  { value: "mega", label: "Mega (> $200B)", min: 200e9, max: Infinity },
  { value: "large", label: "Large ($10B – $200B)", min: 10e9, max: 200e9 },
  { value: "mid", label: "Mid ($2B – $10B)", min: 2e9, max: 10e9 },
  { value: "small", label: "Small (< $2B)", min: 0, max: 2e9 },
] as const;

export const PE_BUCKETS = [
  { value: "value", label: "Under 15", test: (v: number) => v > 0 && v < 15 },
  { value: "fair", label: "15 – 30", test: (v: number) => v >= 15 && v <= 30 },
  { value: "growth", label: "Over 30", test: (v: number) => v > 30 },
  { value: "negative", label: "Negative (losses)", test: (v: number) => v <= 0 },
] as const;

export interface Filters {
  text: string;
  quick: QuickFilter;
  exchange: string;
  industry: string;
  priceMin: string;
  priceMax: string;
  changeMin: string;
  changeMax: string;
  cap: string;
  pe: string;
}

export const EMPTY_FILTERS: Filters = {
  text: "",
  quick: "all",
  exchange: "",
  industry: "",
  priceMin: "",
  priceMax: "",
  changeMin: "",
  changeMax: "",
  cap: "",
  pe: "",
};

export function countAdvanced(f: Filters) {
  return [f.exchange, f.industry, f.priceMin, f.priceMax, f.changeMin, f.changeMax, f.cap, f.pe].filter(Boolean).length;
}

const n = (s: string) => (s.trim() === "" ? null : Number(s));

export function applyFilters(rows: WatchRow[], f: Filters): WatchRow[] {
  const text = f.text.trim().toLowerCase();
  const pMin = n(f.priceMin), pMax = n(f.priceMax), cMin = n(f.changeMin), cMax = n(f.changeMax);
  const cap = CAP_BUCKETS.find((b) => b.value === f.cap);
  const pe = PE_BUCKETS.find((b) => b.value === f.pe);

  return rows.filter((r) => {
    if (text && !r.symbol.toLowerCase().includes(text) && !(r.name ?? "").toLowerCase().includes(text)) return false;
    const cp = r.changePercent;
    switch (f.quick) {
      case "gainers": if (cp == null || cp <= 0) return false; break;
      case "losers": if (cp == null || cp >= 0) return false; break;
      case "movers": if (cp == null || Math.abs(cp) < 2) return false; break;
      case "near-high": if (r.price == null || r.week52High == null || r.price < r.week52High * 0.95) return false; break;
      case "near-low": if (r.price == null || r.week52Low == null || r.price > r.week52Low * 1.05) return false; break;
    }
    if (f.exchange && r.exchange !== f.exchange) return false;
    if (f.industry && r.industry !== f.industry) return false;
    if (pMin != null && (r.price == null || r.price < pMin)) return false;
    if (pMax != null && (r.price == null || r.price > pMax)) return false;
    if (cMin != null && (cp == null || cp < cMin)) return false;
    if (cMax != null && (cp == null || cp > cMax)) return false;
    if (cap && (r.marketCap == null || r.marketCap < cap.min || r.marketCap >= cap.max)) return false;
    if (pe && (r.pe == null || !pe.test(r.pe))) return false;
    return true;
  });
}

// ---------- CSV ----------

export function toCsv(rows: WatchRow[]) {
  const cols: [string, (r: WatchRow) => string | number | null][] = [
    ["Symbol", (r) => r.symbol],
    ["Name", (r) => r.name],
    ["Exchange", (r) => r.exchange],
    ["Industry", (r) => r.industry],
    ["Price", (r) => r.price],
    ["Change", (r) => r.change],
    ["Change %", (r) => r.changePercent],
    ["Open", (r) => r.open],
    ["Day High", (r) => r.high],
    ["Day Low", (r) => r.low],
    ["Previous Close", (r) => r.prevClose],
    ["Market Cap", (r) => r.marketCap],
    ["P/E (TTM)", (r) => r.pe],
    ["EPS (TTM)", (r) => r.eps],
    ["Beta", (r) => r.beta],
    ["Dividend Yield %", (r) => r.dividendYield],
    ["Avg Volume (10D)", (r) => r.avgVolume],
    ["52W High", (r) => r.week52High],
    ["52W Low", (r) => r.week52Low],
    ["Last Updated (UTC)", (r) => (r.updated ? new Date(r.updated).toISOString() : null)],
  ];
  const esc = (v: string | number | null) => {
    if (v == null) return "";
    const s = String(v);
    // Quote when needed; prefix formulas to prevent CSV injection in spreadsheets.
    const safe = /^[=+\-@]/.test(s) && typeof v === "string" ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [cols.map((c) => c[0]).join(","), ...rows.map((r) => cols.map(([, get]) => esc(get(r))).join(","))].join("\n");
}

export function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
