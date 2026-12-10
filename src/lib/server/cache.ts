import "server-only";

/**
 * Tiny in-memory cache for provider responses.
 *
 * Why not `fetch` caching / `use cache`? Free providers often answer a rate-limit
 * with HTTP 200 + an error message. We must validate before caching, and we want
 * to keep serving the last good value if the provider later fails.
 *
 * - Only successful (validated) values are stored.
 * - Concurrent calls for the same key share one in-flight request.
 * - If a refresh fails, the last good value is returned (marked stale) for up to `staleMs`.
 */

interface Entry<T> {
  value: T;
  storedAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_ENTRIES = 2000;

export interface Cached<T> {
  value: T;
  /** Unix ms when the value was fetched from the provider. */
  fetchedAt: number;
  stale: boolean;
}

export async function cached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
  staleMs = 24 * 60 * 60 * 1000,
): Promise<Cached<T>> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && now - hit.storedAt < ttlMs) {
    return { value: hit.value, fetchedAt: hit.storedAt, stale: false };
  }

  let pending = inflight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = loader();
    inflight.set(key, pending);
    pending.then(
      () => inflight.delete(key),
      () => inflight.delete(key),
    );
  }

  try {
    const value = await pending;
    const existing = store.get(key);
    // Another waiter may already have stored this exact result.
    const storedAt = existing && existing.value === value ? existing.storedAt : Date.now();
    if (!existing || existing.value !== value) {
      if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string);
      store.set(key, { value, storedAt });
    }
    return { value, fetchedAt: storedAt, stale: false };
  } catch (err) {
    if (hit && now - hit.storedAt < staleMs) {
      return { value: hit.value, fetchedAt: hit.storedAt, stale: true };
    }
    throw err;
  }
}
