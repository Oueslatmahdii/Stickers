"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type {
  ApiErrorBody,
  ApiResponse,
  CandleSeries,
  MarketStatus,
  MoversData,
  NewsItem,
  Quote,
  SearchResult,
  Snapshot,
  Timeframe,
} from "@/types/market";

export class ClientApiError extends Error {
  constructor(
    public code: ApiErrorBody["error"]["code"] | "NETWORK",
    message: string,
    public status: number,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

async function getApi<T>(path: string, signal?: AbortSignal): Promise<ApiResponse<T>> {
  let res: Response;
  try {
    res = await fetch(path, { signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ClientApiError("NETWORK", "You appear to be offline, or the server is unreachable.", 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error;
    throw new ClientApiError(err?.code ?? "UPSTREAM_ERROR", err?.message ?? `Request failed (${res.status}).`, res.status, err?.retryAfter);
  }
  return body as ApiResponse<T>;
}

/** Retry transient failures only; config/404 errors won't fix themselves. */
function retry(count: number, err: unknown) {
  if (err instanceof ClientApiError) {
    if (["MISSING_API_KEY", "NOT_FOUND", "BAD_REQUEST"].includes(err.code)) return false;
  }
  return count < 2;
}

function retryDelay(attempt: number, err: unknown) {
  if (err instanceof ClientApiError && err.retryAfter) return Math.min(err.retryAfter * 1000, 30_000);
  return Math.min(1000 * 2 ** attempt, 10_000);
}

const MIN = 60_000;
const common = { retry, retryDelay } as const;

export function useQuotes(symbols: string[]) {
  const key = symbols.join(",");
  return useQuery({
    queryKey: ["quotes", key],
    queryFn: ({ signal }) => getApi<Record<string, Quote | null>>(`/api/quotes?symbols=${encodeURIComponent(key)}`, signal),
    enabled: symbols.length > 0,
    refetchInterval: MIN,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function useSnapshots(symbols: string[]) {
  const key = symbols.join(",");
  return useQuery({
    queryKey: ["snapshots", key],
    queryFn: ({ signal }) => getApi<Snapshot[]>(`/api/snapshots?symbols=${encodeURIComponent(key)}`, signal),
    enabled: symbols.length > 0,
    refetchInterval: MIN,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function useOverview(symbol: string) {
  return useQuery({
    queryKey: ["overview", symbol],
    queryFn: ({ signal }) => getApi<Snapshot>(`/api/stocks/${encodeURIComponent(symbol)}/overview`, signal),
    refetchInterval: MIN,
    staleTime: 30_000,
    ...common,
  });
}

export function useCandles(symbol: string, tf: Timeframe) {
  return useQuery({
    queryKey: ["candles", symbol, tf],
    queryFn: ({ signal }) => getApi<CandleSeries>(`/api/stocks/${encodeURIComponent(symbol)}/candles?tf=${tf}`, signal),
    staleTime: tf === "1D" ? 5 * MIN : tf === "5D" ? 10 * MIN : 60 * MIN,
    refetchInterval: tf === "1D" ? 5 * MIN : false,
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function useCompanyNews(symbol: string) {
  return useQuery({
    queryKey: ["news", symbol],
    queryFn: ({ signal }) => getApi<NewsItem[]>(`/api/stocks/${encodeURIComponent(symbol)}/news`, signal),
    staleTime: 15 * MIN,
    ...common,
  });
}

export function useMarketNews() {
  return useQuery({
    queryKey: ["market-news"],
    queryFn: ({ signal }) => getApi<NewsItem[]>(`/api/market/news`, signal),
    staleTime: 15 * MIN,
    ...common,
  });
}

export function useMovers(all: boolean) {
  return useQuery({
    queryKey: ["movers", all],
    queryFn: ({ signal }) => getApi<MoversData>(`/api/market/movers${all ? "?all=1" : ""}`, signal),
    staleTime: 30 * MIN,
    placeholderData: keepPreviousData,
    ...common,
  });
}

export function useMarketStatus() {
  return useQuery({
    queryKey: ["market-status"],
    queryFn: ({ signal }) => getApi<MarketStatus>(`/api/market/status`, signal),
    refetchInterval: MIN,
    staleTime: 30_000,
    ...common,
  });
}

export function useSearch(q: string) {
  const query = q.trim();
  return useQuery({
    queryKey: ["search", query.toLowerCase()],
    queryFn: ({ signal }) => getApi<SearchResult[]>(`/api/search?q=${encodeURIComponent(query)}`, signal),
    enabled: query.length >= 1,
    staleTime: 60 * MIN,
    placeholderData: keepPreviousData,
    ...common,
  });
}
