"use client";

import { Star } from "lucide-react";
import { addToWatchlist, isWatched, MAX_WATCHLIST, removeFromWatchlist, useWatchlist } from "@/lib/storage/watchlist";
import { useHydrated } from "@/lib/storage/local-store";
import { useToast } from "./toast";
import { cx } from "./ui";

/** Add/remove a ticker from the local watchlist, with a confirmation toast. */
export function WatchButton({
  symbol,
  name,
  variant = "icon",
  className,
}: {
  symbol: string;
  name?: string | null;
  variant?: "icon" | "full";
  className?: string;
}) {
  const items = useWatchlist();
  const hydrated = useHydrated();
  const toast = useToast();
  const watched = hydrated && isWatched(items, symbol);

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (watched) {
      const restore = removeFromWatchlist(symbol);
      toast({ tone: "info", message: `${symbol} removed from your watchlist`, undo: restore });
    } else {
      const r = addToWatchlist(symbol, name);
      if (r === "added") toast({ tone: "success", message: `${symbol} added to your watchlist`, link: { href: "/watchlist", label: "View" } });
      else if (r === "full") toast({ tone: "info", message: `Your watchlist is full (${MAX_WATCHLIST} tickers max).` });
    }
  };

  const label = watched ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={watched}
        className={cx(
          "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors",
          watched
            ? "border border-border bg-surface text-fg hover:bg-surface-2"
            : "bg-accent text-accent-fg hover:opacity-90",
          className,
        )}
      >
        <Star className={cx("size-4", watched && "fill-warn text-warn")} aria-hidden />
        {watched ? "In watchlist" : "Add to watchlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={watched}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-surface-2",
        watched ? "text-warn" : "text-subtle hover:text-fg",
        className,
      )}
    >
      <Star className={cx("size-4", watched && "fill-current")} aria-hidden />
    </button>
  );
}
