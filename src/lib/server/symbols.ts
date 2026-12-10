import "server-only";
import { badRequest } from "./errors";
import { parseSymbol } from "./respond";

/** Parse "AAPL,MSFT" into a validated, de-duplicated list. */
export function parseSymbolList(raw: string | null, max: number): string[] {
  if (!raw) throw badRequest("Missing `symbols` parameter.");
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const s = parseSymbol(part);
    if (s && !out.includes(s)) out.push(s);
  }
  if (out.length === 0) throw badRequest("No valid symbols supplied.");
  if (out.length > max) throw badRequest(`At most ${max} symbols per request.`);
  return out;
}

/**
 * Run a per-symbol loader; individual failures become null so one bad ticker
 * never breaks the whole list. If *every* symbol fails, rethrow the first
 * error (e.g. a missing API key) so the UI can explain it.
 */
export async function settleAll<T>(symbols: string[], load: (s: string) => Promise<T>) {
  const results = await Promise.allSettled(symbols.map(load));
  if (results.every((r) => r.status === "rejected")) {
    throw (results[0] as PromiseRejectedResult).reason;
  }
  return results.map((r) => (r.status === "fulfilled" ? r.value : null));
}
