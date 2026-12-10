"use client";

import { INDEX_PROXIES } from "@/config/markets";
import { useCandles } from "@/lib/client/api";
import { periodChange } from "@/lib/calculations/indicators";
import { PriceChart } from "@/components/charts/price-chart";
import { ChangeText } from "@/components/common/change";
import { Freshness } from "@/components/common/freshness";
import { ErrorState } from "@/components/common/states";
import { Card, Segmented, Skeleton } from "@/components/common/ui";
import type { Timeframe } from "@/types/market";
import Link from "next/link";
import { useState } from "react";

const TFS = ["1D", "5D", "1M", "6M", "1Y", "5Y"] as const satisfies readonly Timeframe[];

export function MarketChart({ symbol, onSymbol }: { symbol: string; onSymbol: (s: string) => void }) {
  const [tf, setTf] = useState<(typeof TFS)[number]>("1M");
  const q = useCandles(symbol, tf);
  const series = q.data?.data;
  const proxy = INDEX_PROXIES.find((i) => i.symbol === symbol);
  const pc = series ? periodChange(series.candles, series.visibleFrom) : null;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">{proxy?.short ?? symbol} performance</h2>
            <Link href={`/stocks/${symbol}`} className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted hover:text-accent">
              {symbol}
            </Link>
          </div>
          <div className="mt-1 flex items-center gap-2 text-[13px]">
            {pc ? <ChangeText change={pc.change} percent={pc.percent} /> : <Skeleton className="h-4 w-28" />}
            <span className="text-subtle">over this period</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Index"
            value={symbol}
            onChange={onSymbol}
            className="sm:hidden"
            options={INDEX_PROXIES.map((i) => ({ value: i.symbol, label: i.symbol }))}
          />
          <Segmented label="Timeframe" value={tf} onChange={setTf} options={TFS.map((t) => ({ value: t, label: t }))} />
        </div>
      </div>
      <div className="px-2 pt-2 pb-1">
        {q.isError && !series ? (
          <div className="flex h-[300px] items-center justify-center">
            <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
          </div>
        ) : series ? (
          <div className={q.isFetching && q.isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <PriceChart
              candles={series.candles}
              visibleFrom={series.visibleFrom}
              intraday={series.intraday}
              chartType="area"
              showVolume={false}
              height={300}
              minimal
            />
          </div>
        ) : (
          <Skeleton className="m-3 h-[276px]" />
        )}
      </div>
      <div className="flex items-center justify-between border-t border-border px-5 py-2.5">
        <Freshness meta={q.data?.meta} note="Twelve Data free plan" />
        <span className="text-xs text-subtle">{series?.intraday ? "Times in ET" : "Daily closes"}</span>
      </div>
    </Card>
  );
}
