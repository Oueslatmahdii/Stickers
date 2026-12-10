"use client";

import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useCompanyNews, useOverview } from "@/lib/client/api";
import { pushRecent } from "@/lib/storage/recent";
import { rememberName } from "@/lib/storage/watchlist";
import { fmtDateTime, fmtPrice } from "@/lib/utils/format";
import { ChangeText } from "@/components/common/change";
import { Freshness } from "@/components/common/freshness";
import { NewsList } from "@/components/common/news-list";
import { EmptyState, ErrorState } from "@/components/common/states";
import { Button, Card, CardHeader, Skeleton } from "@/components/common/ui";
import { WatchButton } from "@/components/common/watch-button";
import { MarketStatusPill } from "@/components/home/market-status";
import { ChartSection } from "@/components/stocks/chart-section";
import { AboutPanel, FundamentalsPanel, KeyStats } from "@/components/stocks/stock-panels";
import { useSearchDialog } from "@/components/search/search-dialog";
import { ClientApiError } from "@/lib/client/api";

export function StockView({ symbol }: { symbol: string }) {
  const overview = useOverview(symbol);
  const news = useCompanyNews(symbol);
  const { open } = useSearchDialog();
  const data = overview.data?.data;
  const name = data?.profile?.name ?? null;
  const q = data?.quote;

  useEffect(() => {
    if (!data) return;
    pushRecent(symbol, name);
    if (name) rememberName(symbol, name);
    document.title = `${symbol}${q?.price != null ? ` ${fmtPrice(q.price)}` : ""} · ${name ?? "Stock"} · S-Tickers`;
  }, [data, symbol, name, q?.price]);

  const notFound = overview.error instanceof ClientApiError && overview.error.code === "NOT_FOUND";
  // Only a genuinely unknown ticker replaces the page. Any other failure (rate limit,
  // provider outage) keeps the chart, which comes from a different provider.
  if (notFound && !data) {
    return (
      <Card className="mt-4">
        <EmptyState
          icon={<SearchX className="size-5" />}
          title={`We couldn't find “${symbol}”`}
          message="This ticker doesn't exist, isn't listed in the US, or has no recent price data."
          action={<Button variant="primary" onClick={open}>Search for a stock</Button>}
        />
      </Card>
    );
  }
  const failed = overview.isError && !data;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/watchlist" className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-fg">
          <ArrowLeft className="size-3.5" /> Watchlist
        </Link>

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface text-sm font-bold text-muted shadow-card">
              {data?.profile?.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- provider logo CDN
                <img src={data.profile.logo} alt="" className="size-full bg-white object-contain p-1.5" />
              ) : (
                symbol.slice(0, 2)
              )}
            </div>
            <div className="min-w-0">
              {data || failed ? (
                <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{name ?? symbol}</h1>
              ) : (
                <Skeleton className="h-7 w-48" />
              )}
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span className="rounded bg-surface-2 px-1.5 py-0.5 text-xs font-bold text-fg">{symbol}</span>
                {data?.profile?.exchange && <span>{data.profile.exchange}</span>}
                {data?.profile?.industry && (
                  <>
                    <span aria-hidden>·</span>
                    <span>{data.profile.industry}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <WatchButton symbol={symbol} name={name} variant="full" />
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
          {data ? (
            <>
              <span className="num text-4xl font-semibold tracking-tight">{fmtPrice(q?.price, data.profile?.currency ?? "USD")}</span>
              <ChangeText className="pb-1 text-base" change={q?.change ?? null} percent={q?.changePercent ?? null} />
              <span className="pb-1.5 text-xs text-subtle">today</span>
            </>
          ) : failed ? null : (
            <Skeleton className="h-10 w-56" />
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <MarketStatusPill />
          {q?.timestamp && <span className="text-xs text-subtle">Last price at {fmtDateTime(q.timestamp, { timeZone: "America/New_York" })}</span>}
          <Freshness meta={overview.data?.meta} />
        </div>
      </div>

      <ChartSection symbol={symbol} />

      {data ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <KeyStats data={data} />
            <FundamentalsPanel data={data} />
          </div>
          <div className="space-y-6">
            <AboutPanel data={data} />
            <Card>
              <CardHeader title="Latest news" subtitle="Last 14 days" action={<Freshness meta={news.data?.meta} />} />
              <NewsList query={news} limit={8} />
            </Card>
          </div>
        </div>
      ) : failed ? (
        <Card>
          <ErrorState error={overview.error} onRetry={() => overview.refetch()} />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      )}

      <p className="text-center text-xs text-subtle">
        Information is for educational purposes only and is not investment advice. Prices may be delayed.
      </p>
    </div>
  );
}
