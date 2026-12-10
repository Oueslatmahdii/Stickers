"use client";

import { z } from "zod";
import { createLocalStore, useLocalStore } from "./local-store";

const ItemSchema = z.object({
  symbol: z.string().regex(/^[A-Z0-9][A-Z0-9.\-]{0,14}$/),
  name: z.string().max(200).nullable().optional(),
  addedAt: z.number(),
});

const WatchlistSchema = z.object({
  version: z.literal(1),
  items: z.array(ItemSchema).max(200),
});

export type WatchlistItem = z.infer<typeof ItemSchema>;
export type Watchlist = z.infer<typeof WatchlistSchema>;

export const MAX_WATCHLIST = 40;

export const watchlistStore = createLocalStore("stk.watchlist.v1", WatchlistSchema, { version: 1, items: [] });

export function useWatchlist() {
  const list = useLocalStore(watchlistStore);
  return list.items;
}

export function isWatched(items: WatchlistItem[], symbol: string) {
  return items.some((i) => i.symbol === symbol);
}

/** Returns false if the symbol was already saved or the list is full. */
export function addToWatchlist(symbol: string, name?: string | null): "added" | "duplicate" | "full" {
  const s = symbol.toUpperCase();
  const current = watchlistStore.get().items;
  if (isWatched(current, s)) return "duplicate";
  if (current.length >= MAX_WATCHLIST) return "full";
  watchlistStore.set((w) => ({ ...w, items: [...w.items, { symbol: s, name: name ?? null, addedAt: Date.now() }] }));
  return "added";
}

/** Removes a ticker and returns an `undo` function that restores it at the same position. */
export function removeFromWatchlist(symbol: string): () => void {
  const items = watchlistStore.get().items;
  const index = items.findIndex((i) => i.symbol === symbol);
  const item = items[index];
  watchlistStore.set((w) => ({ ...w, items: w.items.filter((i) => i.symbol !== symbol) }));
  return () => {
    if (!item) return;
    watchlistStore.set((w) => {
      if (isWatched(w.items, symbol)) return w;
      const next = [...w.items];
      next.splice(Math.min(index, next.length), 0, item);
      return { ...w, items: next };
    });
  };
}

export function moveInWatchlist(symbol: string, dir: -1 | 1) {
  watchlistStore.set((w) => {
    const i = w.items.findIndex((x) => x.symbol === symbol);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= w.items.length) return w;
    const items = [...w.items];
    [items[i], items[j]] = [items[j], items[i]];
    return { ...w, items };
  });
}

/** Fill in a company name we learned later (e.g. from the profile endpoint). */
export function rememberName(symbol: string, name: string) {
  const item = watchlistStore.get().items.find((i) => i.symbol === symbol);
  if (!item || item.name === name) return;
  watchlistStore.set((w) => ({ ...w, items: w.items.map((i) => (i.symbol === symbol ? { ...i, name } : i)) }));
}

export { WatchlistSchema };
