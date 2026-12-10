"use client";

import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef, useState } from "react";
import { bollinger, ema, macd, rsi, sma, vwap, type Series } from "@/lib/calculations/indicators";
import type { IndicatorId } from "@/lib/storage/preferences";
import { fmtCompact, fmtNumber } from "@/lib/utils/format";
import type { Candle } from "@/types/market";

export type ChartType = "candles" | "line" | "area";

interface Props {
  candles: Candle[];
  visibleFrom: number;
  intraday: boolean;
  chartType: ChartType;
  showVolume: boolean;
  indicators?: IndicatorId[];
  height?: number;
  /** Simpler look for the home page. */
  minimal?: boolean;
}

function readColors() {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return {
    bg: v("--surface"),
    fg: v("--fg-muted"),
    grid: v("--border"),
    border: v("--border"),
    up: v("--up"),
    down: v("--down"),
    accent: v("--accent"),
    subtle: v("--fg-subtle"),
  };
}

const OVERLAY_COLORS = {
  sma20: "#f59f00",
  sma50: "#ae3ec9",
  sma200: "#1098ad",
  ema20: "#e8590c",
  bb: "#748ffc",
  vwap: "#d6336c",
} as const;

const t = (x: number) => x as UTCTimestamp;

/** "#0d8a5f" + 0.3 → "rgba(13,138,95,0.3)". The chart canvas can't use color-mix(). */
function alpha(hex: string, a: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return hex;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function line(series: Series, candles: Candle[]) {
  const out: { time: UTCTimestamp; value: number }[] = [];
  for (let i = 0; i < candles.length; i++) {
    const v = series[i];
    if (v != null && Number.isFinite(v)) out.push({ time: t(candles[i].time), value: v });
  }
  return out;
}

interface Legend {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number | null;
  change: number;
}

export function PriceChart({
  candles,
  visibleFrom,
  intraday,
  chartType,
  showVolume,
  indicators: indicatorsProp,
  height = 420,
  minimal = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<SeriesType>[]>([]);
  const [legend, setLegend] = useState<Legend | null>(null);
  // Callers often pass a fresh array every render. Depend on its *contents*
  // (a string key), otherwise the chart effect below re-runs every render and,
  // because it sets state, loops forever.
  const indKey = (indicatorsProp ?? []).join(",");
  const indicators = useMemo(() => (indKey ? indKey.split(",") : []) as IndicatorId[], [indKey]);
  const { resolvedTheme } = useTheme();

  const byTime = useMemo(() => {
    const m = new Map<number, number>();
    candles.forEach((c, i) => m.set(c.time, i));
    return m;
  }, [candles]);

  // Create the chart once.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: 11 },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, rightOffset: 4, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Normal },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
    });
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = [];
    };
  }, []);

  // Theme colors.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const c = readColors();
    chart.applyOptions({
      layout: { textColor: c.fg, panes: { separatorColor: c.border, separatorHoverColor: c.border } },
      grid: {
        vertLines: { color: minimal ? "transparent" : c.grid, style: LineStyle.Dotted },
        horzLines: { color: c.grid, style: LineStyle.Dotted },
      },
      crosshair: {
        vertLine: { color: c.subtle, labelBackgroundColor: c.subtle, style: LineStyle.Dashed },
        horzLine: { color: c.subtle, labelBackgroundColor: c.subtle, style: LineStyle.Dashed },
      },
      timeScale: { timeVisible: intraday, secondsVisible: false },
    });
  }, [resolvedTheme, intraday, minimal]);

  // (Re)build series whenever data or display options change.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || candles.length === 0) return;
    for (const s of seriesRef.current) chart.removeSeries(s);
    seriesRef.current = [];
    const c = readColors();
    const add = <T extends SeriesType>(s: ISeriesApi<T>) => {
      seriesRef.current.push(s as unknown as ISeriesApi<SeriesType>);
      return s;
    };

    const closes = candles.map((x) => x.close);
    const firstVisible = candles.find((x) => x.time >= visibleFrom) ?? candles[0];
    const last = candles[candles.length - 1];
    const trendUp = last.close >= firstVisible.open;

    // Main price series
    let main: ISeriesApi<SeriesType>;
    if (chartType === "candles") {
      main = add(
        chart.addSeries(CandlestickSeries, {
          upColor: c.up,
          downColor: c.down,
          wickUpColor: c.up,
          wickDownColor: c.down,
          borderVisible: false,
          priceLineStyle: LineStyle.Dashed,
        }),
      );
      main.setData(candles.map((x) => ({ time: t(x.time), open: x.open, high: x.high, low: x.low, close: x.close })));
    } else if (chartType === "line") {
      main = add(chart.addSeries(LineSeries, { color: c.accent, lineWidth: 2, priceLineStyle: LineStyle.Dashed }));
      main.setData(candles.map((x) => ({ time: t(x.time), value: x.close })));
    } else {
      const col = trendUp ? c.up : c.down;
      main = add(
        chart.addSeries(AreaSeries, {
          lineColor: col,
          topColor: alpha(col, 0.28),
          bottomColor: alpha(col, 0.0),
          lineWidth: 2,
          priceLineStyle: LineStyle.Dashed,
        }),
      );
      main.setData(candles.map((x) => ({ time: t(x.time), value: x.close })));
    }

    // Volume (bottom 20% of the price pane)
    const hasVolume = candles.some((x) => x.volume != null && x.volume > 0);
    if (showVolume && hasVolume) {
      const vol = add(chart.addSeries(HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false }));
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      vol.setData(
        candles.map((x) => ({
          time: t(x.time),
          value: x.volume ?? 0,
          color: alpha(x.close >= x.open ? c.up : c.down, 0.35),
        })),
      );
      main.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
    } else {
      main.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.08 } });
    }

    // Overlays
    const overlay = (data: Series, color: string, width: 1 | 2 = 2, style = LineStyle.Solid) => {
      const s = add(chart.addSeries(LineSeries, { color, lineWidth: width, lineStyle: style, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }));
      s.setData(line(data, candles));
    };
    if (indicators.includes("sma20")) overlay(sma(closes, 20), OVERLAY_COLORS.sma20);
    if (indicators.includes("sma50")) overlay(sma(closes, 50), OVERLAY_COLORS.sma50);
    if (indicators.includes("sma200")) overlay(sma(closes, 200), OVERLAY_COLORS.sma200);
    if (indicators.includes("ema20")) overlay(ema(closes, 20), OVERLAY_COLORS.ema20);
    if (indicators.includes("bb")) {
      const b = bollinger(closes);
      overlay(b.upper, OVERLAY_COLORS.bb, 1);
      overlay(b.mid, OVERLAY_COLORS.bb, 1, LineStyle.Dashed);
      overlay(b.lower, OVERLAY_COLORS.bb, 1);
    }
    if (indicators.includes("vwap") && intraday) overlay(vwap(candles), OVERLAY_COLORS.vwap);

    // Oscillators in their own panes
    let pane = 1;
    if (indicators.includes("rsi")) {
      const s = add(chart.addSeries(LineSeries, { color: "#ae3ec9", lineWidth: 2, priceLineVisible: false }, pane));
      s.setData(line(rsi(closes), candles));
      s.createPriceLine({ price: 70, color: c.down, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: "" });
      s.createPriceLine({ price: 30, color: c.up, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: "" });
      pane++;
    }
    if (indicators.includes("macd")) {
      const m = macd(closes);
      const h = add(chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane));
      h.setData(
        candles
          .map((x, i) => (m.hist[i] != null ? { time: t(x.time), value: m.hist[i]!, color: alpha(m.hist[i]! >= 0 ? c.up : c.down, 0.55) } : null))
          .filter((x) => x != null),
      );
      const l1 = add(chart.addSeries(LineSeries, { color: c.accent, lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane));
      l1.setData(line(m.line, candles));
      const l2 = add(chart.addSeries(LineSeries, { color: "#f59f00", lineWidth: 1, priceLineVisible: false, lastValueVisible: false }, pane));
      l2.setData(line(m.signal, candles));
      pane++;
    }
    const panes = chart.panes();
    panes.forEach((p, i) => p.setStretchFactor(i === 0 ? 3 : 1));

    // Show the requested window; earlier bars remain available by panning.
    const from = Math.max(visibleFrom, candles[0].time);
    chart.timeScale().setVisibleRange({ from: t(from), to: t(last.time) });

    // Legend follows the crosshair (falls back to the latest bar).
    const toLegend = (i: number): Legend => {
      const x = candles[i];
      const prev = i > 0 ? candles[i - 1].close : x.open;
      return { o: x.open, h: x.high, l: x.low, c: x.close, v: x.volume, change: ((x.close - prev) / prev) * 100 };
    };
    setLegend(toLegend(candles.length - 1));
    const onMove = (param: { time?: Time }) => {
      const i = param.time != null ? byTime.get(param.time as number) : undefined;
      setLegend(toLegend(i ?? candles.length - 1));
    };
    chart.subscribeCrosshairMove(onMove);
    return () => chart.unsubscribeCrosshairMove(onMove);
  }, [candles, visibleFrom, chartType, showVolume, indicators, intraday, resolvedTheme, byTime]);

  const oscillatorPanes = (indicators.includes("rsi") ? 1 : 0) + (indicators.includes("macd") ? 1 : 0);

  return (
    <div className="relative">
      {legend && !minimal && (
        <div className="num pointer-events-none absolute top-1 left-1 z-10 flex flex-wrap gap-x-3 gap-y-0.5 rounded-md bg-surface/80 px-2 py-1 text-[11px] text-muted backdrop-blur-sm">
          <span>O <b className="font-medium text-fg">{fmtNumber(legend.o)}</b></span>
          <span>H <b className="font-medium text-fg">{fmtNumber(legend.h)}</b></span>
          <span>L <b className="font-medium text-fg">{fmtNumber(legend.l)}</b></span>
          <span>C <b className="font-medium text-fg">{fmtNumber(legend.c)}</b></span>
          <span className={legend.change >= 0 ? "text-up" : "text-down"}>
            {legend.change >= 0 ? "+" : ""}
            {fmtNumber(legend.change)}%
          </span>
          {legend.v != null && <span>Vol <b className="font-medium text-fg">{fmtCompact(legend.v)}</b></span>}
        </div>
      )}
      <div ref={containerRef} style={{ height: height + oscillatorPanes * 110 }} className="w-full" />
    </div>
  );
}
