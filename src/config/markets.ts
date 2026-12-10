/**
 * Free plans don't include index values (S&P 500, Nasdaq…) directly, so we
 * track the largest ETFs that follow each index. They move almost identically
 * in percentage terms, but their *price* is not the index level — the UI says so.
 */
export const INDEX_PROXIES = [
  { symbol: "SPY", index: "S&P 500", short: "S&P 500" },
  { symbol: "QQQ", index: "Nasdaq-100", short: "Nasdaq 100" },
  { symbol: "DIA", index: "Dow Jones Industrial Average", short: "Dow Jones" },
  { symbol: "IWM", index: "Russell 2000", short: "Russell 2000" },
] as const;

export type IndexProxy = (typeof INDEX_PROXIES)[number];

export const TIMEFRAME_LABELS: Record<string, string> = {
  "1D": "1 day",
  "5D": "5 days",
  "1M": "1 month",
  "3M": "3 months",
  "6M": "6 months",
  "1Y": "1 year",
  "5Y": "5 years",
  MAX: "All available history",
};
