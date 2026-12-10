import "server-only";
import { rateLimited } from "./errors";

/**
 * Sliding-window limiter so we stay under each provider's free-tier limit.
 * Calls wait in a queue for a free slot; if the wait would exceed `maxWaitMs`
 * we fail fast with a 429 so the client can retry later instead of hanging.
 *
 * Note: on serverless hosting this is per-instance, which is fine for a
 * low-traffic portfolio app; HTTP caching keeps upstream traffic low anyway.
 */
export class RateLimiter {
  private stamps: number[] = [];
  private chain: Promise<void> = Promise.resolve();

  constructor(
    private provider: string,
    private limit: number,
    private windowMs: number,
    private maxWaitMs: number,
  ) {}

  schedule<T>(task: () => Promise<T>): Promise<T> {
    const slot = this.chain.then(() => this.acquire());
    // Keep the chain alive even if acquire rejects.
    this.chain = slot.catch(() => undefined);
    return slot.then(task);
  }

  private async acquire(): Promise<void> {
    const now = Date.now();
    this.stamps = this.stamps.filter((t) => now - t < this.windowMs);
    if (this.stamps.length < this.limit) {
      this.stamps.push(now);
      return;
    }
    const wait = this.windowMs - (now - this.stamps[0]) + 25;
    if (wait > this.maxWaitMs) {
      throw rateLimited(this.provider, Math.ceil(wait / 1000));
    }
    await new Promise((r) => setTimeout(r, wait));
    return this.acquire();
  }
}
