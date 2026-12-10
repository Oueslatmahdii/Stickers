"use client";

import { INDEX_PROXIES } from "@/config/markets";
import { useCandles, useQuotes } from "@/lib/client/api";
import { fmtPrice } from "@/lib/utils/format";
import { ChangeText } from "@/components/common/change";
import { Sparkline } from "@/components/charts/sparkline";
import { Skeleton, cx } from "@/components/common/ui";
import { ErrorState } from "@/components/common/states";
import type { Quote } from "@/types/market";

function IndexCard({
  symbol,
  name,
  quote,
  loading,
  selected,
  onSelect,
}: {
  symbol: string;
  name: string;
  quote: Quote | null | undefined;
  loading: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const candles = useCandles(symbol, "1M");
  const series = candles.data?.data;
  const values = series ? series.candles.filter((c) => c.time >= series.visibleFrom).map((c) => c.close) : [];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cx(
        "group flex min-w-0 flex-col rounded-2xl border bg-surface p-4 text-left shadow-card transition-all hover:border-border-strong",
        selected ? "border-accent ring-2 ring-[var(--ring)]" : "border-border",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] font-semibold text-fg">{name}</span>
        <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted">{symbol}</span>
      </div>
      {loading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : (
        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="num text-xl font-semibold tracking-tight text-fg">{fmtPrice(quote?.price)}</div>
            <ChangeText className="text-[13px]" change={quote?.change ?? null} percent={quote?.changePercent ?? null} />
          </div>
          <Sparkline values={values} width={88} height={34} className="shrink-0" />
        </div>
      )}
    </button>
  );
}

export function IndexCards({ selected, onSelect }: { selected: string; onSelect: (s: string) => void }) {
  const symbols = INDEX_PROXIES.map((i) => i.symbol);
  const { data, isLoading, isError, error, refetch } = useQuotes(symbols);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {INDEX_PROXIES.map((i) => (
          <IndexCard
            key={i.symbol}
            symbol={i.symbol}
            name={i.short}
            quote={data?.data[i.symbol]}
            loading={isLoading}
            selected={selected === i.symbol}
            onSelect={() => onSelect(i.symbol)}
          />
        ))}
      </div>
      {isError && !data && (
        <div className="mt-3 rounded-2xl border border-border bg-surface">
          <ErrorState compact error={error} onRetry={() => refetch()} />
        </div>
      )}
      <p className="mt-2 text-xs text-subtle">
        Indices are tracked through the ETFs that follow them (e.g. SPY for the S&P 500). Percentage moves are nearly identical; prices are the ETF&apos;s, not the index level.
      </p>
    </div>
  );
}
