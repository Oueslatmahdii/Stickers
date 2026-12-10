"use client";

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, ChevronsUpDown, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { setTablePrefs, usePrefs } from "@/lib/storage/preferences";
import { moveInWatchlist, removeFromWatchlist } from "@/lib/storage/watchlist";
import { fmtCompact, fmtDateTime, fmtMoneyCompact, fmtNumber, fmtPercent, fmtPrice } from "@/lib/utils/format";
import { ChangePill, ChangeText } from "@/components/common/change";
import { RangeBar } from "@/components/common/range-bar";
import { IconButton, Skeleton, cx } from "@/components/common/ui";
import { useToast } from "@/components/common/toast";
import type { WatchRow } from "./rows";

/** Column metadata used by the column picker. */
export const COLUMN_LABELS: Record<string, { label: string; help?: string }> = {
  price: { label: "Price" },
  change: { label: "Change" },
  changePercent: { label: "Change %" },
  dayRange: { label: "Day range", help: "Today's low and high, with the current price marked." },
  open: { label: "Open" },
  high: { label: "Day high" },
  low: { label: "Day low" },
  prevClose: { label: "Prev. close", help: "Price at the end of the previous trading day." },
  marketCap: { label: "Market cap", help: "Total value of all shares: price × shares outstanding." },
  pe: { label: "P/E", help: "Price ÷ earnings per share over the last 12 months. Higher can mean investors expect growth." },
  eps: { label: "EPS", help: "Earnings per share over the last 12 months." },
  avgVolume: { label: "Avg vol (10D)", help: "Average shares traded per day over the last 10 days." },
  week52: { label: "52W range", help: "Lowest and highest price over the past year." },
  beta: { label: "Beta", help: "Volatility vs. the market. 1 = moves with the market; above 1 = swings more." },
  dividendYield: { label: "Div. yield", help: "Yearly dividends as a % of the share price." },
  industry: { label: "Industry" },
  exchange: { label: "Exchange" },
  updated: { label: "Last trade" },
};

const num = (v: number | null) => v ?? undefined;

function Cell({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return loading ? <Skeleton className="ml-auto h-4 w-14" /> : <>{children}</>;
}

/** Briefly highlights a price cell when it changes. */
function FlashPrice({ value, currency }: { value: number | null; currency: string }) {
  const prev = useRef(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && prev.current != null && value != null && value !== prev.current) {
      const cls = value > prev.current ? "flash-up" : "flash-down";
      el.classList.remove("flash-up", "flash-down");
      void el.offsetWidth; // restart animation
      el.classList.add(cls);
    }
    prev.current = value;
  }, [value]);
  return (
    <span ref={ref} className="num rounded px-1 font-semibold text-fg">
      {fmtPrice(value, currency)}
    </span>
  );
}

export function WatchlistTable({ rows }: { rows: WatchRow[] }) {
  const prefs = usePrefs();
  const toast = useToast();
  const sorting = prefs.table.sorting as SortingState;
  const compact = prefs.table.density === "compact";
  const visibility = useMemo<VisibilityState>(
    () => Object.fromEntries(prefs.table.hiddenColumns.map((c) => [c, false])),
    [prefs.table.hiddenColumns],
  );
  const manualOrder = sorting.length === 0;

  const columns = useMemo<ColumnDef<WatchRow>[]>(
    () => [
      {
        id: "symbol",
        header: "Ticker",
        accessorFn: (r) => r.symbol,
        enableHiding: false,
        cell: ({ row: { original: r } }) => (
          <Link href={`/stocks/${r.symbol}`} className="group/link flex min-w-0 items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2 text-[10px] font-bold text-muted">
              {r.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- logos from provider CDN
                <img src={r.logo} alt="" className="size-full bg-white object-contain p-0.5" loading="lazy" />
              ) : (
                r.symbol.slice(0, 2)
              )}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-fg group-hover/link:text-accent">{r.symbol}</span>
              <span className="block max-w-[11rem] truncate text-xs text-subtle">
                {r.missing ? <span className="text-warn">No data for this symbol</span> : (r.name ?? "—")}
              </span>
            </span>
          </Link>
        ),
      },
      {
        id: "price",
        header: "Price",
        accessorFn: (r) => num(r.price),
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <FlashPrice value={r.price} currency={r.currency} />
          </Cell>
        ),
      },
      {
        id: "change",
        header: "Change",
        accessorFn: (r) => num(r.change),
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <ChangeText change={r.change} percent={null} showArrow={false} className="text-[13px]" />
          </Cell>
        ),
      },
      {
        id: "changePercent",
        header: "Change %",
        accessorFn: (r) => num(r.changePercent),
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <ChangePill percent={r.changePercent} />
          </Cell>
        ),
      },
      {
        id: "dayRange",
        header: "Day range",
        enableSorting: false,
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <RangeBar low={r.low} high={r.high} value={r.price} compact />
          </Cell>
        ),
      },
      ...(
        [
          ["open", (r: WatchRow) => r.open, (r: WatchRow) => fmtPrice(r.open, r.currency)],
          ["high", (r: WatchRow) => r.high, (r: WatchRow) => fmtPrice(r.high, r.currency)],
          ["low", (r: WatchRow) => r.low, (r: WatchRow) => fmtPrice(r.low, r.currency)],
          ["prevClose", (r: WatchRow) => r.prevClose, (r: WatchRow) => fmtPrice(r.prevClose, r.currency)],
          ["marketCap", (r: WatchRow) => r.marketCap, (r: WatchRow) => fmtMoneyCompact(r.marketCap)],
          ["pe", (r: WatchRow) => r.pe, (r: WatchRow) => fmtNumber(r.pe, 1)],
          ["eps", (r: WatchRow) => r.eps, (r: WatchRow) => fmtNumber(r.eps)],
          ["avgVolume", (r: WatchRow) => r.avgVolume, (r: WatchRow) => fmtCompact(r.avgVolume)],
          ["beta", (r: WatchRow) => r.beta, (r: WatchRow) => fmtNumber(r.beta)],
          ["dividendYield", (r: WatchRow) => r.dividendYield, (r: WatchRow) => fmtPercent(r.dividendYield, 2, false)],
        ] as const
      ).map(
        ([id, get, fmt]): ColumnDef<WatchRow> => ({
          id,
          header: COLUMN_LABELS[id].label,
          accessorFn: (r) => num(get(r)),
          sortUndefined: "last",
          cell: ({ row: { original: r } }) => (
            <Cell loading={r.loading}>
              <span className="num text-muted">{fmt(r)}</span>
            </Cell>
          ),
        }),
      ),
      {
        id: "week52",
        header: "52W range",
        enableSorting: false,
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <RangeBar low={r.week52Low} high={r.week52High} value={r.price} compact />
          </Cell>
        ),
      },
      {
        id: "industry",
        header: "Industry",
        accessorFn: (r) => r.industry ?? undefined,
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => <span className="block max-w-[10rem] truncate text-muted">{r.industry ?? "—"}</span>,
      },
      {
        id: "exchange",
        header: "Exchange",
        accessorFn: (r) => r.exchange ?? undefined,
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => (
          <span className="block max-w-[9rem] truncate text-muted" title={r.exchange ?? undefined}>
            {r.exchange?.replace(/, INC\.?|\s+INC\.?|STOCK EXCHANGE/gi, "").trim() ?? "—"}
          </span>
        ),
      },
      {
        id: "updated",
        header: "Last trade",
        accessorFn: (r) => num(r.updated),
        sortUndefined: "last",
        cell: ({ row: { original: r } }) => (
          <Cell loading={r.loading}>
            <span className="text-xs whitespace-nowrap text-subtle">{fmtDateTime(r.updated)}</span>
          </Cell>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row: { original: r } }) => (
          <div className="flex items-center justify-end gap-0.5">
            {manualOrder && (
              <>
                <IconButton label={`Move ${r.symbol} up`} onClick={() => moveInWatchlist(r.symbol, -1)} disabled={r.order === 0}>
                  <ArrowUp className="size-3.5" />
                </IconButton>
                <IconButton label={`Move ${r.symbol} down`} onClick={() => moveInWatchlist(r.symbol, 1)}>
                  <ArrowDown className="size-3.5" />
                </IconButton>
              </>
            )}
            <IconButton
              label={`Remove ${r.symbol}`}
              className="hover:bg-down-soft hover:text-down"
              onClick={() => {
                const undo = removeFromWatchlist(r.symbol);
                toast({ tone: "info", message: `${r.symbol} removed`, undo });
              }}
            >
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
        ),
      },
    ],
    [manualOrder, toast],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnVisibility: visibility },
    onSortingChange: (up) => setTablePrefs({ sorting: typeof up === "function" ? up(sorting) : up }),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (r) => r.symbol,
    enableSortingRemoval: true,
  });

  const leftAligned = new Set(["symbol", "industry", "exchange", "dayRange", "week52"]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-y border-border bg-surface-2/50">
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                const canSort = h.column.getCanSort();
                const left = leftAligned.has(h.column.id);
                return (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    className={cx(
                      "px-3 py-2.5 text-[11px] font-medium tracking-wide whitespace-nowrap text-subtle uppercase",
                      left ? "text-left" : "text-right",
                      h.column.id === "symbol" && "sticky left-0 z-10 bg-surface pl-5",
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={h.column.getToggleSortingHandler()}
                        className={cx("inline-flex items-center gap-1 uppercase hover:text-fg", sorted && "text-fg")}
                        title={COLUMN_LABELS[h.column.id]?.help}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {sorted === "asc" ? (
                          <ChevronUp className="size-3.5" />
                        ) : sorted === "desc" ? (
                          <ChevronDown className="size-3.5" />
                        ) : (
                          <ChevronsUpDown className="size-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      <span title={COLUMN_LABELS[h.column.id]?.help}>{flexRender(h.column.columnDef.header, h.getContext())}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="group border-b border-border transition-colors last:border-0 hover:bg-surface-2/50">
              {row.getVisibleCells().map((cell) => (
                <td
                  key={cell.id}
                  className={cx(
                    "px-3",
                    compact ? "py-1.5" : "py-3",
                    leftAligned.has(cell.column.id) ? "text-left" : "text-right",
                    cell.column.id === "symbol" && "sticky left-0 z-10 bg-surface pl-5 group-hover:bg-surface-2",
                  )}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
