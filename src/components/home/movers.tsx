"use client";

import { ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMovers } from "@/lib/client/api";
import { setPrefs, usePrefs } from "@/lib/storage/preferences";
import { fmtCompact, fmtPrice } from "@/lib/utils/format";
import { ChangePill } from "@/components/common/change";
import { ErrorState } from "@/components/common/states";
import { Card, Segmented, Skeleton, cx } from "@/components/common/ui";
import { WatchButton } from "@/components/common/watch-button";
import { useHydrated } from "@/lib/storage/local-store";
import type { Mover } from "@/types/market";

type Tab = "gainers" | "losers" | "mostActive";

const TABS = [
  { value: "gainers", label: "Gainers" },
  { value: "losers", label: "Losers" },
  { value: "mostActive", label: "Most active" },
] as const;

const EXPLAIN: Record<Tab, string> = {
  gainers: "Largest % price increase vs. the previous close.",
  losers: "Largest % price decrease vs. the previous close.",
  mostActive: "Highest number of shares traded during the session.",
};

export function Movers() {
  const [tab, setTab] = useState<Tab>("gainers");
  const [expanded, setExpanded] = useState(false);
  const prefs = usePrefs();
  const hydrated = useHydrated();
  const quality = hydrated ? prefs.moversQualityFilter : true;
  const q = useMovers(!quality);
  const data = q.data?.data;
  const rows: Mover[] = data ? data[tab] : [];
  const shown = expanded ? rows : rows.slice(0, 10);
  const filtered = data?.filtered[tab] ?? 0;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">Top movers</h2>
          <p className="mt-0.5 text-xs text-muted">{EXPLAIN[tab]}</p>
        </div>
        <Segmented label="Movers list" value={tab} onChange={(v) => { setTab(v); setExpanded(false); }} options={TABS} />
      </div>

      {q.isError && !data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-y border-border bg-surface-2/50 text-left text-[11px] font-medium tracking-wide text-subtle uppercase">
                <th className="w-10 py-2 pl-5 font-medium">#</th>
                <th className="py-2 font-medium">Ticker</th>
                <th className="py-2 text-right font-medium">Price</th>
                <th className="py-2 text-right font-medium">Change</th>
                <th className="py-2 text-right font-medium">Volume</th>
                <th className="w-12 py-2 pr-3" />
              </tr>
            </thead>
            <tbody className={cx(q.isFetching && q.isPlaceholderData && "opacity-60")}>
              {!data &&
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td colSpan={6} className="px-5 py-3">
                      <Skeleton className="h-5 w-full" />
                    </td>
                  </tr>
                ))}
              {data && shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-muted">
                    No tickers in this list pass the current filter.
                  </td>
                </tr>
              )}
              {shown.map((m, i) => (
                <tr key={m.symbol} className="group border-b border-border transition-colors last:border-0 hover:bg-surface-2/60">
                  <td className="num py-2.5 pl-5 text-xs text-subtle">{i + 1}</td>
                  <td className="py-2.5">
                    <Link href={`/stocks/${m.symbol}`} className="font-semibold text-fg hover:text-accent">
                      {m.symbol}
                    </Link>
                  </td>
                  <td className="num py-2.5 text-right">{fmtPrice(m.price)}</td>
                  <td className="py-2.5 text-right">
                    <ChangePill percent={m.changePercent} />
                  </td>
                  <td className="num py-2.5 text-right text-muted">{fmtCompact(m.volume)}</td>
                  <td className="py-2.5 pr-3 text-right">
                    <WatchButton symbol={m.symbol} className="opacity-60 group-hover:opacity-100" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-subtle">
        <label className="inline-flex cursor-pointer items-center gap-2 text-muted select-none">
          <input
            type="checkbox"
            className="size-3.5 accent-[var(--accent)]"
            checked={quality}
            onChange={(e) => setPrefs({ moversQualityFilter: e.target.checked })}
          />
          Hide warrants, units & stocks under $1
          {quality && filtered > 0 && <span className="text-subtle">({filtered} hidden)</span>}
        </label>
        <div className="flex items-center gap-3">
          {rows.length > 10 && (
            <button onClick={() => setExpanded((e) => !e)} className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline">
              {expanded ? "Show top 10" : `Show all ${rows.length}`} <ChevronRight className={cx("size-3.5 transition-transform", expanded && "-rotate-90")} />
            </button>
          )}
          <span
            className="inline-flex items-center gap-1"
            title="Alpha Vantage's free plan publishes the top 20 US tickers in each list based on the most recent completed trading session."
          >
            <Info className="size-3.5" aria-hidden />
            {data?.lastUpdated ? `As of ${data.lastUpdated.replace("US/Eastern", "ET")}` : "Alpha Vantage"}
            {q.data?.meta.stale && <span className="text-warn">(saved copy)</span>}
          </span>
        </div>
      </div>
    </Card>
  );
}
