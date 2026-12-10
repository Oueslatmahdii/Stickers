"use client";

import { z } from "zod";
import { createLocalStore, useLocalStore } from "./local-store";

const RecentSchema = z.array(z.object({ symbol: z.string().max(16), name: z.string().max(200).nullable() })).max(20);

export const recentStore = createLocalStore("stk.recent.v1", RecentSchema, []);

export const useRecent = () => useLocalStore(recentStore);

export function pushRecent(symbol: string, name: string | null) {
  recentStore.set((list) => [{ symbol, name }, ...list.filter((r) => r.symbol !== symbol)].slice(0, 6));
}
