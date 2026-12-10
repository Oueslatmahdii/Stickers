"use client";

import { Activity, BarChart3, CandlestickChart, ChartArea, ChartLine } from "lucide-react";
import { INDICATOR_INFO } from "@/config/indicators";
import { TIMEFRAME_LABELS } from "@/config/markets";
import { useCandles } from "@/lib/client/api";
import { periodChange } from "@/lib/calculations/indicators";
import { useHydrated } from "@/lib/storage/local-store";
import { INDICATORS, setPrefs, TIMEFRAMES, usePrefs, DEFAULT_PREFS, type IndicatorId } from "@/lib/storage/preferences";
import { PriceChart, type ChartType } from "@/components/charts/price-chart";
import { ChangeText } from "@/components/common/change";
import { Freshness } from "@/components/common/freshness";
import { Popover } from "@/components/common/popover";
import { ErrorState } from "@/components/common/states";
import { Badge, Button, Card, Segmented, Skeleton, cx } from "@/components/common/ui";
import { useState } from "react";
import type { Timeframe } from "@/types/market";

const CHART_TYPES = [
  { value: "candles", label: <CandlestickChart className="size-4" />, title: "Candlesticks" },
  { value: "line", label: <ChartLine className="size-4" />, title: "Line" },
  { value: "area", label: <ChartArea className="size-4" />, title: "Area" },
] as const;

export function ChartSection({ symbol }: { symbol: string }) {
  const prefs = usePrefs();
  const hydrated = useHydrated();
  const p = hydrated ? prefs : DEFAULT_PREFS;
  // Timeframe/chart type start from the user's saved defaults but changing them here is per-visit.
  const [tf, setTf] = useState<Timeframe | null>(null);
  const [type, setType] = useState<ChartType | null>(null);
  const timeframe = tf ?? p.defaultTimeframe;
  const chartType = type ?? p.defaultChartType;
  const indicators = p.indicators;

  const q = useCandles(symbol, timeframe);
  const series = q.data?.data;
  const pc = series ? periodChange(series.candles, series.visibleFrom) : null;
  const toggleIndicator = (id: IndicatorId) =>
    setPrefs({ indicators: indicators.includes(id) ? indicators.filter((i) => i !== id) : [...indicators, id] });
  const active = indicators.filter((i) => !(INDICATOR_INFO[i].intradayOnly && series && !series.intraday));

  return (
    <Card className="overflow-visible">
      <div className="flex flex-col gap-3 px-4 pt-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Timeframe"
            value={timeframe}
            onChange={setTf}
            options={TIMEFRAMES.map((t) => ({ value: t, label: t, title: TIMEFRAME_LABELS[t] }))}
            className="max-w-full overflow-x-auto"
          />
          <div className="flex items-center gap-2">
            <Segmented label="Chart type" value={chartType} onChange={setType} options={CHART_TYPES} />
            <Button
              size="sm"
              onClick={() => setPrefs({ showVolume: !p.showVolume })}
              aria-pressed={p.showVolume}
              title="Show trading volume"
              className={cx(p.showVolume && "border-accent/40 text-accent")}
            >
              <BarChart3 className="size-4" /> <span className="hidden sm:inline">Volume</span>
            </Button>
            <Popover
              className="w-72"
              trigger={({ toggle, open }) => (
                <Button size="sm" onClick={toggle} aria-expanded={open}>
                  <Activity className="size-4" /> <span className="hidden sm:inline">Indicators</span>
                  {indicators.length > 0 && <Badge tone="accent">{indicators.length}</Badge>}
                </Button>
              )}
            >
              <p className="px-2 pt-1 pb-2 text-xs font-medium text-subtle">Technical indicators</p>
              {INDICATORS.map((id) => {
                const info = INDICATOR_INFO[id];
                const disabled = info.intradayOnly && series && !series.intraday;
                return (
                  <label
                    key={id}
                    className={cx("flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface-2", disabled && "opacity-50")}
                  >
                    <input type="checkbox" className="mt-0.5 size-3.5 accent-[var(--accent)]" checked={indicators.includes(id)} onChange={() => toggleIndicator(id)} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm text-fg">
                        <span className="size-2 rounded-full" style={{ background: info.color }} />
                        {info.label}
                      </span>
                      <span className="block text-xs text-subtle">{info.short}{info.intradayOnly && " · 1D/5D only"}</span>
                    </span>
                  </label>
                );
              })}
            </Popover>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
          {pc ? <ChangeText change={pc.change} percent={pc.percent} /> : <Skeleton className="h-4 w-28" />}
          <span className="text-subtle">{TIMEFRAME_LABELS[timeframe].toLowerCase()}</span>
        </div>
      </div>

      <div className="px-1 pt-1 sm:px-2">
        {q.isError && !series ? (
          <div className="flex h-[420px] items-center justify-center">
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          </div>
        ) : series ? (
          <div className={cx("transition-opacity", q.isFetching && q.isPlaceholderData && "opacity-60")}>
            <PriceChart
              candles={series.candles}
              visibleFrom={series.visibleFrom}
              intraday={series.intraday}
              chartType={chartType}
              showVolume={p.showVolume}
              indicators={active}
            />
          </div>
        ) : (
          <Skeleton className="m-3 h-[396px]" />
        )}
      </div>

      {active.length > 0 && (
        <div className="grid gap-3 border-t border-border px-5 py-4 sm:grid-cols-2">
          {active.map((id) => (
            <div key={id} className="flex gap-2.5">
              <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: INDICATOR_INFO[id].color }} />
              <p className="text-xs leading-relaxed text-muted">
                <span className="font-semibold text-fg">{INDICATOR_INFO[id].short}.</span> {INDICATOR_INFO[id].explain}
              </p>
            </div>
          ))}
          <p className="text-[11px] text-subtle sm:col-span-2">
            Indicators describe past prices. They are not predictions or trading signals.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-2.5 text-xs text-subtle">
        <Freshness meta={q.data?.meta} />
        <span>
          {series?.intraday
            ? `Times in ET · ${series.interval.replace("min", "-minute")} bars`
            : series
              ? ({ "1day": "Daily", "1week": "Weekly", "1month": "Monthly" }[series.interval] ?? series.interval) + " bars"
              : ""}
          {" · Scroll to zoom, drag to pan"}
        </span>
      </div>
    </Card>
  );
}
