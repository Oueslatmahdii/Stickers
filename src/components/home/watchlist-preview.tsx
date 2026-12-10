"use client";

import { ArrowRight, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useQuotes } from "@/lib/client/api";
import { useHydrated } from "@/lib/storage/local-store";
import { useWatchlist } from "@/lib/storage/watchlist";
import { fmtPrice } from "@/lib/utils/format";
import { ChangePill } from "@/components/common/change";
import { EmptyState, ErrorState } from "@/components/common/states";
import { Button, Card, CardHeader, Skeleton } from "@/components/common/ui";
import { useSearchDialog } from "@/components/search/search-dialog";

const PREVIEW = 5;

export function WatchlistPreview() {
  const items = useWatchlist();
  const hydrated = useHydrated();
  const { open } = useSearchDialog();
  const first = items.slice(0, PREVIEW);
  const q = useQuotes(first.map((i) => i.symbol));

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="My watchlist"
        subtitle={hydrated && items.length > 0 ? `${items.length} saved ticker${items.length === 1 ? "" : "s"}` : "Your saved tickers"}
        action={
          <Button size="sm" variant="ghost" onClick={open} aria-label="Add a ticker">
            <Plus className="size-4" /> Add
          </Button>
        }
      />
      {!hydrated ? (
        <div className="space-y-3 px-5 pb-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<Star className="size-5" />}
          title="Start your watchlist"
          message="Search for any US stock or ETF and tap the star to follow it here. Your list is saved in this browser."
          action={
            <Button variant="primary" onClick={open}>
              <Plus className="size-4" /> Add your first ticker
            </Button>
          }
        />
      ) : (
        <>
          {q.isError && !q.data && <ErrorState compact error={q.error} onRetry={() => q.refetch()} />}
          <ul className="flex-1 px-2">
            {first.map((item) => {
              const quote = q.data?.data[item.symbol];
              return (
                <li key={item.symbol}>
                  <Link
                    href={`/stocks/${item.symbol}`}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-fg">{item.symbol}</span>
                      <span className="block truncate text-xs text-subtle">{item.name ?? "—"}</span>
                    </span>
                    {q.isLoading ? (
                      <Skeleton className="h-8 w-28" />
                    ) : (
                      <span className="flex flex-col items-end gap-0.5">
                        <span className="num text-sm font-medium">{fmtPrice(quote?.price)}</span>
                        <ChangePill percent={quote?.changePercent} className="min-w-0 px-1 py-0 text-xs" />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href="/watchlist"
            className="mt-auto flex items-center justify-center gap-1 border-t border-border px-5 py-3 text-[13px] font-medium text-accent hover:bg-surface-2/50"
          >
            {items.length > PREVIEW ? `View all ${items.length} tickers` : "Open full watchlist"} <ArrowRight className="size-3.5" />
          </Link>
        </>
      )}
    </Card>
  );
}
