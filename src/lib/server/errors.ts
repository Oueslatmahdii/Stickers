import "server-only";
import type { ApiErrorBody } from "@/types/market";

type Code = ApiErrorBody["error"]["code"];

export class ApiError extends Error {
  constructor(
    public code: Code,
    message: string,
    public status: number,
    public provider?: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

export const missingKey = (provider: string, envVar: string) =>
  new ApiError(
    "MISSING_API_KEY",
    `${provider} API key is not configured. Add ${envVar} to .env.local and restart the server.`,
    503,
    provider,
  );

export const rateLimited = (provider: string, retryAfter: number) =>
  new ApiError(
    "RATE_LIMITED",
    `${provider} free-tier rate limit reached. Retrying shortly.`,
    429,
    provider,
    retryAfter,
  );

export const upstream = (provider: string, message: string) =>
  new ApiError("UPSTREAM_ERROR", message, 502, provider);

export const notFound = (message: string, provider?: string) =>
  new ApiError("NOT_FOUND", message, 404, provider);

export const badRequest = (message: string) => new ApiError("BAD_REQUEST", message, 400);
