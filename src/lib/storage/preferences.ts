"use client";

import { z } from "zod";
import { createLocalStore, useLocalStore } from "./local-store";

export const TIMEFRAMES = ["1D", "5D", "1M", "3M", "6M", "1Y", "5Y", "MAX"] as const;
export const CHART_TYPES = ["candles", "line", "area"] as const;

export const INDICATORS = ["sma20", "sma50", "sma200", "ema20", "bb", "vwap", "rsi", "macd"] as const;
export type IndicatorId = (typeof INDICATORS)[number];

export interface Preferences {
  version: 1;
  defaultTimeframe: (typeof TIMEFRAMES)[number];
  defaultChartType: (typeof CHART_TYPES)[number];
  indicators: IndicatorId[];
  showVolume: boolean;
  moversQualityFilter: boolean;
  table: {
    hiddenColumns: string[];
    sorting: { id: string; desc: boolean }[];
    density: "comfortable" | "compact";
  };
}

export const DEFAULT_PREFS: Preferences = {
  version: 1,
  defaultTimeframe: "6M",
  defaultChartType: "candles",
  indicators: [],
  showVolume: true,
  moversQualityFilter: true,
  table: {
    hiddenColumns: ["open", "high", "low", "beta", "dividendYield", "week52"],
    sorting: [],
    density: "comfortable",
  },
};

const D = DEFAULT_PREFS;
// Each field falls back to its default on its own, so one bad value
// (or a field added in a later version) never wipes the user's other settings.
const PrefsSchema = z.object({
  version: z.literal(1).catch(1),
  defaultTimeframe: z.enum(TIMEFRAMES).catch(D.defaultTimeframe),
  defaultChartType: z.enum(CHART_TYPES).catch(D.defaultChartType),
  indicators: z.array(z.enum(INDICATORS)).catch(D.indicators),
  showVolume: z.boolean().catch(D.showVolume),
  moversQualityFilter: z.boolean().catch(D.moversQualityFilter),
  table: z
    .object({
      hiddenColumns: z.array(z.string()).catch(D.table.hiddenColumns),
      sorting: z.array(z.object({ id: z.string(), desc: z.boolean() })).catch(D.table.sorting),
      density: z.enum(["comfortable", "compact"]).catch(D.table.density),
    })
    .catch(D.table),
});

export const prefsStore = createLocalStore("stk.prefs.v1", PrefsSchema, DEFAULT_PREFS);

export function usePrefs() {
  return useLocalStore(prefsStore);
}

export function setPrefs(patch: Partial<Preferences>) {
  prefsStore.set((p) => ({ ...p, ...patch }));
}

export function setTablePrefs(patch: Partial<Preferences["table"]>) {
  prefsStore.set((p) => ({ ...p, table: { ...p.table, ...patch } }));
}

export { PrefsSchema };
