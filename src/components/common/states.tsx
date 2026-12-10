"use client";

import { AlertTriangle, KeyRound, RefreshCw, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { ClientApiError } from "@/lib/client/api";
import { Button, cx } from "./ui";

/** Friendly, specific error messages instead of a generic "something went wrong". */
export function ErrorState({
  error,
  onRetry,
  compact,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}) {
  const e = error instanceof ClientApiError ? error : null;
  let Icon = AlertTriangle;
  let title = "Couldn't load this data";
  let message = e?.message ?? "An unexpected error occurred.";

  if (e?.code === "MISSING_API_KEY") {
    Icon = KeyRound;
    title = "Data provider not connected";
  } else if (e?.code === "NETWORK") {
    Icon = WifiOff;
    title = "You're offline";
  } else if (e?.code === "RATE_LIMITED") {
    title = "Free data limit reached";
    message = `${e.message} The free data plan allows a limited number of requests per minute.`;
  } else if (e?.code === "NOT_FOUND") {
    title = "No data available";
  }

  return (
    <div
      role="alert"
      className={cx(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 px-4 py-6" : "gap-3 px-6 py-10",
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-warn-soft text-warn">
        <Icon className="size-5" aria-hidden />
      </div>
      <div>
        <p className="text-sm font-semibold text-fg">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{message}</p>
      </div>
      {onRetry && e?.code !== "MISSING_API_KEY" && e?.code !== "NOT_FOUND" && (
        <Button size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden /> Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  message: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col items-center justify-center gap-3 px-6 py-12 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">{icon}</div>
      <div>
        <p className="text-[15px] font-semibold text-fg">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{message}</p>
      </div>
      {action}
    </div>
  );
}
