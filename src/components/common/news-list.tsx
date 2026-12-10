"use client";

import { ExternalLink, Newspaper } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ApiResponse, NewsItem } from "@/types/market";
import { fmtRelative } from "@/lib/utils/format";
import { useNow } from "./freshness";
import { EmptyState, ErrorState } from "./states";
import { Skeleton } from "./ui";

export function NewsList({
  query,
  limit = 8,
  withImages = false,
}: {
  query: UseQueryResult<ApiResponse<NewsItem[]>, unknown>;
  limit?: number;
  withImages?: boolean;
}) {
  const now = useNow(60_000);
  if (query.isError && !query.data) return <ErrorState compact error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data) {
    return (
      <div className="space-y-4 px-5 pb-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    );
  }
  const items = query.data.data.slice(0, limit);
  if (items.length === 0) {
    return <EmptyState icon={<Newspaper className="size-5" />} title="No recent news" message="No articles were published in the last two weeks." />;
  }
  return (
    <ul className="divide-y divide-border">
      {items.map((n) => (
        <li key={n.id}>
          <a
            href={n.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/50"
          >
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm leading-snug font-medium text-fg group-hover:text-accent">{n.headline}</p>
              {withImages && n.summary && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{n.summary}</p>}
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-subtle">
                <span className="font-medium">{n.source}</span>
                <span aria-hidden>·</span>
                <time dateTime={new Date(n.datetime).toISOString()}>{fmtRelative(n.datetime, now)}</time>
                <ExternalLink className="size-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
              </p>
            </div>
            {withImages && n.image && (
              // eslint-disable-next-line @next/next/no-img-element -- external news thumbnails from arbitrary hosts
              <img src={n.image} alt="" loading="lazy" className="hidden size-16 shrink-0 rounded-lg bg-surface-2 object-cover sm:block" />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
