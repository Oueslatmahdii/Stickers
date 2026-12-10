import "server-only";
import { ApiError } from "./errors";
import type { ApiErrorBody } from "@/types/market";

/**
 * JSON success response. `sMaxAge` lets a CDN (e.g. Vercel's) share the response
 * across all visitors, which is what really protects the free-tier quotas.
 */
export function ok(body: unknown, sMaxAge: number) {
  return Response.json(body, {
    headers: {
      "Cache-Control": `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=${sMaxAge * 4}`,
    },
  });
}

export function fail(err: unknown) {
  const e =
    err instanceof ApiError
      ? err
      : new ApiError("UPSTREAM_ERROR", "Unexpected server error.", 500);
  if (!(err instanceof ApiError)) console.error(err);
  const body: ApiErrorBody = {
    error: { code: e.code, message: e.message, provider: e.provider, retryAfter: e.retryAfter },
  };
  return Response.json(body, {
    status: e.status,
    headers: {
      "Cache-Control": "no-store",
      ...(e.retryAfter ? { "Retry-After": String(e.retryAfter) } : {}),
    },
  });
}

const SYMBOL_RE = /^[A-Z0-9][A-Z0-9.\-]{0,14}$/;

/** Normalize and validate a ticker symbol coming from the URL. */
export function parseSymbol(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = decodeURIComponent(raw).trim().toUpperCase();
  return SYMBOL_RE.test(s) ? s : null;
}
