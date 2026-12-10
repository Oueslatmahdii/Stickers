import "server-only";
import { rateLimited, upstream } from "./errors";

/** GET JSON with a timeout. Never cached by Next — caching is handled in cache.ts. */
export async function getJson(provider: string, url: string, timeoutMs = 10_000): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const reason = err instanceof Error && err.name === "TimeoutError" ? "timed out" : "is unreachable";
    throw upstream(provider, `${provider} ${reason}.`);
  }
  if (res.status === 429) {
    const retry = Number(res.headers.get("retry-after")) || 60;
    throw rateLimited(provider, retry);
  }
  if (res.status === 401 || res.status === 403) {
    throw upstream(provider, `${provider} rejected the request (HTTP ${res.status}). Check the API key or plan access.`);
  }
  if (!res.ok) {
    throw upstream(provider, `${provider} returned HTTP ${res.status}.`);
  }
  try {
    return await res.json();
  } catch {
    throw upstream(provider, `${provider} returned an unreadable response.`);
  }
}

/** Parse a provider number that may come as string, number, "", "None" or null. */
export function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const n = Number(v.replace(/[%,]/g, "").trim());
    return v.trim() !== "" && Number.isFinite(n) ? n : null;
  }
  return null;
}

export function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}
