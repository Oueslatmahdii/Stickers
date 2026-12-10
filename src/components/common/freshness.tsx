"use client";

import { Clock } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { Meta } from "@/types/market";
import { fmtDateTime, fmtRelative } from "@/lib/utils/format";
import { cx } from "./ui";

/**
 * A shared clock that ticks every 30s so "x min ago" labels stay accurate.
 * It only runs in the browser; during server rendering it reports 0.
 */
let now = 0;
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      clockListeners.forEach((l) => l());
    }, 30_000);
  }
  return () => {
    clockListeners.delete(cb);
    if (clockListeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function readClock() {
  if (now === 0) now = Date.now();
  return now;
}

// The parameter is kept for call-site readability; all callers share one 30s clock.
export function useNow(_interval?: number) {
  return useSyncExternalStore(subscribeClock, readClock, () => 0);
}

/**
 * "Updated 2 min ago · Finnhub". Shows the time *our server* fetched the data;
 * the quote's own trade time is shown separately where relevant.
 */
export function Freshness({ meta, note, className }: { meta?: Meta; note?: string; className?: string }) {
  const now = useNow();
  if (!meta) return null;
  return (
    <span
      className={cx("inline-flex items-center gap-1 text-xs text-subtle", className)}
      title={`Fetched ${fmtDateTime(meta.fetchedAt)}${note ? ` · ${note}` : ""}`}
    >
      <Clock className="size-3" aria-hidden />
      {meta.stale ? (
        <span className="text-warn">Showing saved data from {fmtRelative(meta.fetchedAt, now)}</span>
      ) : (
        <span>Updated {fmtRelative(meta.fetchedAt, now)}</span>
      )}
      <span aria-hidden>·</span>
      <span>{meta.source}</span>
    </span>
  );
}
