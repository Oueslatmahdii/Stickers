"use client";

import { Columns3, Download, Plus, Rows3, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSnapshots } from "@/lib/client/api";
import { useHydrated } from "@/lib/storage/local-store";
import { setTablePrefs, usePrefs } from "@/lib/storage/preferences";
import { rememberName, useWatchlist } from "@/lib/storage/watchlist";
import { Freshness } from "@/components/common/freshness";
import { Popover } from "@/components/common/popover";
import { EmptyState, ErrorState } from "@/components/common/states";
import { Badge, Button, Card, Skeleton, cx } from "@/components/common/ui";
import { useSearchDialog } from "@/components/search/search-dialog";
import {
  applyFilters,
  buildRows,
  CAP_BUCKETS,
  countAdvanced,
  download,
  EMPTY_FILTERS,
  PE_BUCKETS,
  QUICK_FILTERS,
  toCsv,
  type Filters,
} from "@/components/watchlist/rows";
import { COLUMN_LABELS, WatchlistTable } from "@/components/watchlist/watchlist-table";

const inputCls =
  "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-fg outline-none placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-[var(--ring)]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

export function WatchlistView() {
  const items = useWatchlist();
  const hydrated = useHydrated();
  const prefs = usePrefs();
  const { open } = useSearchDialog();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  // Sorted so that reordering the list doesn't trigger a new request.
  const symbols = useMemo(() => items.map((i) => i.symbol).sort(), [items]);
  const q = useSnapshots(symbols);

  // Remember company names locally so the list looks right even before data loads.
  useEffect(() => {
    q.data?.data.forEach((s) => s.profile?.name && rememberName(s.symbol, s.profile.name));
  }, [q.data]);

  const rows = useMemo(() => buildRows(items, q.data?.data, q.isLoading || q.isPlaceholderData), [items, q.data, q.isLoading, q.isPlaceholderData]);
  const visible = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const exchanges = useMemo(() => [...new Set(rows.map((r) => r.exchange).filter(Boolean))].sort() as string[], [rows]);
  const industries = useMemo(() => [...new Set(rows.map((r) => r.industry).filter(Boolean))].sort() as string[], [rows]);
  const advanced = countAdvanced(filters);
  const anyFilter = advanced > 0 || filters.quick !== "all" || filters.text !== "";
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  const up = rows.filter((r) => (r.changePercent ?? 0) > 0).length;
  const down = rows.filter((r) => (r.changePercent ?? 0) < 0).length;

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">My watchlist</h1>
          <p className="mt-1 text-sm text-muted">
            {items.length === 0 ? (
              "Saved in this browser — no account needed."
            ) : (
              <>
                {items.length} ticker{items.length === 1 ? "" : "s"}
                {q.data && (
                  <>
                    {" · "}
                    <span className="text-up">{up} up</span>
                    {" · "}
                    <span className="text-down">{down} down</span>
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <Button variant="primary" onClick={open}>
          <Plus className="size-4" /> Add ticker
        </Button>
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Star className="size-5" />}
            title="Your watchlist is empty"
            message="Add stocks and ETFs you want to follow. You'll be able to sort, filter and compare them side by side here."
            action={
              <Button variant="primary" onClick={open}>
                <Search className="size-4" /> Search for a stock
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-visible">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 px-4 pt-4 pb-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                <input
                  value={filters.text}
                  onChange={(e) => set({ text: e.target.value })}
                  placeholder="Filter by ticker or name"
                  className={cx(inputCls, "pl-9")}
                  aria-label="Filter saved tickers"
                />
              </div>
              <Button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className={cx(showFilters && "border-accent text-accent")}>
                <SlidersHorizontal className="size-4" /> Filters
                {advanced > 0 && <Badge tone="accent">{advanced}</Badge>}
              </Button>
              <div className="ml-auto flex items-center gap-2">
                <Popover
                  className="w-56"
                  trigger={({ toggle, open }) => (
                    <Button onClick={toggle} aria-expanded={open}>
                      <Columns3 className="size-4" /> <span className="hidden sm:inline">Columns</span>
                    </Button>
                  )}
                >
                  <p className="px-2 pt-1 pb-2 text-xs font-medium text-subtle">Visible columns</p>
                  <div className="max-h-80 overflow-y-auto">
                    {Object.entries(COLUMN_LABELS).map(([id, { label }]) => {
                      const hidden = prefs.table.hiddenColumns.includes(id);
                      return (
                        <label key={id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">
                          <input
                            type="checkbox"
                            className="size-3.5 accent-[var(--accent)]"
                            checked={!hidden}
                            onChange={() =>
                              setTablePrefs({
                                hiddenColumns: hidden ? prefs.table.hiddenColumns.filter((c) => c !== id) : [...prefs.table.hiddenColumns, id],
                              })
                            }
                          />
                          {label}
                        </label>
                      );
                    })}
                  </div>
                </Popover>
                <Button
                  onClick={() => setTablePrefs({ density: prefs.table.density === "compact" ? "comfortable" : "compact" })}
                  title={prefs.table.density === "compact" ? "Comfortable rows" : "Compact rows"}
                  aria-label="Toggle row density"
                >
                  <Rows3 className="size-4" />
                </Button>
                <Button
                  onClick={() => download(`watchlist-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(visible), "text/csv;charset=utf-8")}
                  disabled={visible.length === 0}
                  title="Export the rows shown below to CSV"
                >
                  <Download className="size-4" /> <span className="hidden sm:inline">Export</span>
                </Button>
              </div>
            </div>

            {/* Quick filters */}
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
              {QUICK_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  title={f.title}
                  onClick={() => set({ quick: f.value })}
                  aria-pressed={filters.quick === f.value}
                  className={cx(
                    "rounded-full border px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors",
                    filters.quick === f.value
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted hover:border-border-strong hover:text-fg",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Advanced filters */}
            {showFilters && (
              <div className="animate-pop grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-2/40 p-3 sm:grid-cols-3 lg:grid-cols-6">
                <Field label="Exchange">
                  <select className={inputCls} value={filters.exchange} onChange={(e) => set({ exchange: e.target.value })}>
                    <option value="">Any</option>
                    {exchanges.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Industry">
                  <select className={inputCls} value={filters.industry} onChange={(e) => set({ industry: e.target.value })}>
                    <option value="">Any</option>
                    {industries.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Market cap">
                  <select className={inputCls} value={filters.cap} onChange={(e) => set({ cap: e.target.value })}>
                    <option value="">Any</option>
                    {CAP_BUCKETS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="P/E ratio">
                  <select className={inputCls} value={filters.pe} onChange={(e) => set({ pe: e.target.value })}>
                    <option value="">Any</option>
                    {PE_BUCKETS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Price ($)">
                  <div className="flex gap-1.5">
                    <input inputMode="decimal" className={inputCls} placeholder="Min" value={filters.priceMin} onChange={(e) => set({ priceMin: e.target.value })} />
                    <input inputMode="decimal" className={inputCls} placeholder="Max" value={filters.priceMax} onChange={(e) => set({ priceMax: e.target.value })} />
                  </div>
                </Field>
                <Field label="Change today (%)">
                  <div className="flex gap-1.5">
                    <input inputMode="decimal" className={inputCls} placeholder="Min" value={filters.changeMin} onChange={(e) => set({ changeMin: e.target.value })} />
                    <input inputMode="decimal" className={inputCls} placeholder="Max" value={filters.changeMax} onChange={(e) => set({ changeMax: e.target.value })} />
                  </div>
                </Field>
              </div>
            )}

            {anyFilter && (
              <div className="flex items-center gap-2 text-xs text-muted">
                Showing {visible.length} of {rows.length}
                <button onClick={() => setFilters(EMPTY_FILTERS)} className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline">
                  <X className="size-3" /> Clear filters
                </button>
              </div>
            )}
          </div>

          {q.isError && !q.data ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : visible.length === 0 ? (
            <p className="border-t border-border px-5 py-12 text-center text-sm text-muted">No tickers match these filters.</p>
          ) : (
            <WatchlistTable rows={visible} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-subtle">
            <Freshness meta={q.data?.meta} note="Refreshes every minute while this tab is open" />
            <span>
              {prefs.table.sorting.length > 0 ? (
                <button className="font-medium text-accent hover:underline" onClick={() => setTablePrefs({ sorting: [] })}>
                  Clear sorting to reorder manually
                </button>
              ) : (
                "Click a column header to sort"
              )}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
