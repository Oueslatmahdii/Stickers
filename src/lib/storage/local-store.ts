"use client";

import { useSyncExternalStore } from "react";
import type { z } from "zod";

/**
 * A small validated localStorage store.
 *
 * - Data is validated with a zod schema on every read; corrupted or
 *   hand-edited values fall back to the default instead of crashing the app.
 * - Works with React's useSyncExternalStore, so every component sees the same value.
 * - Listens to the `storage` event, so changes in one tab appear in other tabs.
 * - All storage access is wrapped in try/catch (private mode, quota, disabled storage).
 */
export interface LocalStore<T> {
  key: string;
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  reset(): void;
  subscribe(cb: () => void): () => void;
  getServerSnapshot(): T;
}

export function createLocalStore<S extends z.ZodType>(
  key: string,
  schema: S,
  fallback: z.infer<S>,
): LocalStore<z.infer<S>> {
  type T = z.infer<S>;
  let cache: { raw: string | null; value: T } | null = null;
  const listeners = new Set<() => void>();

  const read = (): T => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return cache?.value ?? fallback;
    }
    if (cache && cache.raw === raw) return cache.value; // stable reference for React
    let value: T = fallback;
    if (raw != null) {
      try {
        const parsed = schema.safeParse(JSON.parse(raw));
        if (parsed.success) value = parsed.data;
        else console.warn(`[storage] Ignoring invalid data in "${key}".`);
      } catch {
        console.warn(`[storage] Ignoring corrupted JSON in "${key}".`);
      }
    }
    cache = { raw, value };
    return value;
  };

  const emit = () => listeners.forEach((l) => l());

  const onStorage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) emit();
  };

  return {
    key,
    get: read,
    set(next) {
      const value = typeof next === "function" ? (next as (p: T) => T)(read()) : next;
      const raw = JSON.stringify(value);
      try {
        window.localStorage.setItem(key, raw);
        cache = { raw, value };
      } catch {
        // Storage unavailable/full: keep the value in memory for this session.
        cache = { raw: cache?.raw ?? null, value };
      }
      emit();
    },
    reset() {
      try {
        window.localStorage.removeItem(key);
      } catch {}
      cache = null;
      emit();
    },
    subscribe(cb) {
      listeners.add(cb);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    getServerSnapshot: () => fallback,
  };
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
}

/** True after hydration — used to avoid flashing "empty watchlist" before storage is read. */
const noop = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
