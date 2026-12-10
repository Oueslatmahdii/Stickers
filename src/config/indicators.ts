import type { IndicatorId } from "@/lib/storage/preferences";

/** Plain-language explanations shown next to the chart. */
export const INDICATOR_INFO: Record<IndicatorId, { label: string; short: string; explain: string; color: string; intradayOnly?: boolean }> = {
  sma20: {
    label: "SMA 20",
    short: "Simple moving average (20)",
    color: "#f59f00",
    explain: "The average closing price of the last 20 bars. It smooths out daily noise so the short-term trend is easier to see.",
  },
  sma50: {
    label: "SMA 50",
    short: "Simple moving average (50)",
    color: "#ae3ec9",
    explain: "The average of the last 50 closes — a common medium-term trend line. Price above it is often read as an uptrend.",
  },
  sma200: {
    label: "SMA 200",
    short: "Simple moving average (200)",
    color: "#1098ad",
    explain: "The average of the last 200 closes — the classic long-term trend line many investors watch.",
  },
  ema20: {
    label: "EMA 20",
    short: "Exponential moving average (20)",
    color: "#e8590c",
    explain: "Like a moving average, but recent prices count more, so it reacts faster to new moves.",
  },
  bb: {
    label: "Bollinger Bands",
    short: "Bollinger Bands (20, 2)",
    color: "#748ffc",
    explain: "A 20-bar average with bands two standard deviations above and below. Wide bands = volatile; narrow bands = calm. Touching a band is not by itself a buy or sell signal.",
  },
  vwap: {
    label: "VWAP",
    short: "Volume-weighted average price",
    color: "#d6336c",
    intradayOnly: true,
    explain: "The average price paid today, weighted by how many shares traded at each price. Resets every session, so it's shown on 1D and 5D charts only.",
  },
  rsi: {
    label: "RSI",
    short: "Relative Strength Index (14)",
    color: "#ae3ec9",
    explain: "Measures the speed of recent price moves on a 0–100 scale. Above 70 is often called 'overbought', below 30 'oversold' — but strong trends can stay there a long time.",
  },
  macd: {
    label: "MACD",
    short: "MACD (12, 26, 9)",
    color: "#3b5bdb",
    explain: "The gap between a fast (12) and slow (26) moving average, plus a 9-bar signal line. Bars above zero mean short-term momentum is stronger than the longer-term trend.",
  },
};
