"use client";

import { ArrowRight, CornerDownLeft, History, Loader2, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSearch } from "@/lib/client/api";
import { useRecent } from "@/lib/storage/recent";
import { ErrorState } from "@/components/common/states";
import { cx } from "@/components/common/ui";
import { WatchButton } from "@/components/common/watch-button";

const Ctx = createContext<{ open: () => void }>({ open: () => {} });
export const useSearchDialog = () => useContext(Ctx);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(() => ({ open }), [open]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {isOpen && <SearchDialog onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const debounced = useDebounced(q, 250);
  const search = useSearch(debounced);
  const recent = useRecent();
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const showingRecent = q.trim() === "";
  const rows = showingRecent
    ? recent.map((r) => ({ symbol: r.symbol, name: r.name ?? "", type: "" }))
    : (search.data?.data ?? []);
  const typingAhead = q !== debounced || (search.isFetching && !search.data);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const go = (symbol: string) => {
    onClose();
    router.push(`/stocks/${encodeURIComponent(symbol)}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && rows[active]) {
      e.preventDefault();
      go(rows[active].symbol);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh] sm:pt-[14vh]" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search stocks"
        className="animate-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          {typingAhead && q ? (
            <Loader2 className="size-5 shrink-0 animate-spin text-subtle" aria-hidden />
          ) : (
            <Search className="size-5 shrink-0 text-subtle" aria-hidden />
          )}
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            placeholder="Search by ticker or company name…"
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-subtle"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button onClick={onClose} aria-label="Close search" className="rounded-md p-1 text-subtle hover:bg-surface-2 hover:text-fg">
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[min(60vh,440px)] overflow-y-auto p-2">
          {showingRecent && rows.length > 0 && (
            <p className="flex items-center gap-1.5 px-3 pt-1 pb-2 text-xs font-medium text-subtle">
              <History className="size-3.5" aria-hidden /> Recently viewed
            </p>
          )}

          {!showingRecent && search.isError && !search.data && <ErrorState compact error={search.error} onRetry={() => search.refetch()} />}

          {!showingRecent && !typingAhead && search.isSuccess && rows.length === 0 && (
            <p className="px-3 py-10 text-center text-sm text-muted">
              No US-listed stocks or ETFs match “{debounced}”.
            </p>
          )}

          {showingRecent && rows.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-muted">
              Try <span className="font-medium text-fg">AAPL</span>, <span className="font-medium text-fg">Microsoft</span> or{" "}
              <span className="font-medium text-fg">NVDA</span>.
            </div>
          )}

          <ul id={listId} role="listbox" aria-label="Results">
            {rows.map((r, i) => (
              <li
                key={r.symbol}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(r.symbol)}
                className={cx(
                  "group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5",
                  i === active && "bg-surface-2",
                )}
              >
                <span className="flex h-8 min-w-[3.25rem] items-center justify-center rounded-lg bg-accent-soft px-2 text-xs font-bold tracking-wide text-accent">
                  {r.symbol}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-fg">{r.name || r.symbol}</span>
                  {r.type && <span className="block text-xs text-subtle">{r.type}</span>}
                </span>
                <WatchButton symbol={r.symbol} name={r.name} />
                <ArrowRight className={cx("size-4 text-subtle transition-opacity", i === active ? "opacity-100" : "opacity-0")} aria-hidden />
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-subtle sm:flex">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border px-1">↑</kbd>
            <kbd className="rounded border border-border px-1">↓</kbd> navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border px-1">
              <CornerDownLeft className="inline size-3" />
            </kbd>{" "}
            open
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border px-1">esc</kbd> close
          </span>
          <span className="ml-auto">US stocks & ETFs · Finnhub</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
