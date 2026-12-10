"use client";

import { Download, HardDrive, Monitor, Moon, Sun, Trash2, Upload } from "lucide-react";
import { useTheme } from "next-themes";
import { useRef, useState } from "react";
import { z } from "zod";
import { TIMEFRAME_LABELS } from "@/config/markets";
import { useHydrated } from "@/lib/storage/local-store";
import { CHART_TYPES, DEFAULT_PREFS, prefsStore, PrefsSchema, setPrefs, TIMEFRAMES, usePrefs } from "@/lib/storage/preferences";
import { recentStore } from "@/lib/storage/recent";
import { useWatchlist, watchlistStore, WatchlistSchema } from "@/lib/storage/watchlist";
import { download } from "@/components/watchlist/rows";
import { Button, Card, CardHeader, Segmented } from "@/components/common/ui";
import { useToast } from "@/components/common/toast";

const BackupSchema = z.object({
  app: z.literal("s-tickers"),
  version: z.literal(1),
  watchlist: WatchlistSchema,
  preferences: PrefsSchema.optional(),
});

function Row({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-border px-5 py-4 first:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-fg">{title}</p>
        {desc && <p className="mt-0.5 text-xs leading-relaxed text-muted">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const prefs = usePrefs();
  const items = useWatchlist();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const exportData = () => {
    const backup = { app: "s-tickers", version: 1, exportedAt: new Date().toISOString(), watchlist: watchlistStore.get(), preferences: prefsStore.get() };
    download(`s-tickers-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json");
  };

  const importData = async (file: File) => {
    try {
      if (file.size > 1_000_000) throw new Error("too large");
      const parsed = BackupSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) throw new Error("invalid");
      watchlistStore.set(parsed.data.watchlist);
      if (parsed.data.preferences) prefsStore.set(parsed.data.preferences);
      toast({ tone: "success", message: `Imported ${parsed.data.watchlist.items.length} tickers.` });
    } catch {
      toast({ tone: "info", message: "That file isn't a valid S-Tickers backup." });
    }
  };

  const clearAll = () => {
    watchlistStore.reset();
    prefsStore.reset();
    recentStore.reset();
    setTheme("system");
    setConfirmClear(false);
    toast({ tone: "info", message: "All local data was cleared." });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Settings</h1>
        <p className="mt-1 text-sm text-muted">Preferences are saved in this browser only.</p>
      </div>

      <Card>
        <CardHeader title="Appearance" />
        <Row title="Theme" desc="System follows your device setting.">
          <Segmented
            label="Theme"
            value={hydrated ? (theme ?? "system") : "system"}
            onChange={setTheme}
            options={[
              { value: "light", label: <span className="flex items-center gap-1.5"><Sun className="size-3.5" />Light</span> },
              { value: "dark", label: <span className="flex items-center gap-1.5"><Moon className="size-3.5" />Dark</span> },
              { value: "system", label: <span className="flex items-center gap-1.5"><Monitor className="size-3.5" />System</span> },
            ]}
          />
        </Row>
      </Card>

      <Card>
        <CardHeader title="Charts" />
        <Row title="Default timeframe" desc="Used when you open a stock page.">
          <select
            className="h-9 rounded-lg border border-border bg-surface px-3 text-sm text-fg"
            value={prefs.defaultTimeframe}
            onChange={(e) => setPrefs({ defaultTimeframe: e.target.value as (typeof TIMEFRAMES)[number] })}
          >
            {TIMEFRAMES.map((t) => (
              <option key={t} value={t}>
                {t} — {TIMEFRAME_LABELS[t]}
              </option>
            ))}
          </select>
        </Row>
        <Row title="Default chart type">
          <Segmented
            label="Default chart type"
            value={prefs.defaultChartType}
            onChange={(v) => setPrefs({ defaultChartType: v })}
            options={CHART_TYPES.map((c) => ({ value: c, label: c === "candles" ? "Candles" : c === "line" ? "Line" : "Area" }))}
          />
        </Row>
        <Row title="Show volume" desc="Trading volume bars under the price chart.">
          <Segmented
            label="Show volume"
            value={prefs.showVolume ? "on" : "off"}
            onChange={(v) => setPrefs({ showVolume: v === "on" })}
            options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]}
          />
        </Row>
        <Row title="Top movers filter" desc="Hide warrants, units, rights and stocks under $1 from the home page lists.">
          <Segmented
            label="Top movers filter"
            value={prefs.moversQualityFilter ? "on" : "off"}
            onChange={(v) => setPrefs({ moversQualityFilter: v === "on" })}
            options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]}
          />
        </Row>
        <Row title="Reset preferences" desc="Restore default chart, table and filter settings. Your watchlist is kept.">
          <Button onClick={() => { prefsStore.set(DEFAULT_PREFS); toast({ tone: "info", message: "Preferences reset." }); }}>Reset</Button>
        </Row>
      </Card>

      <Card>
        <CardHeader title="Your data" subtitle={hydrated ? `${items.length} tickers saved` : undefined} />
        <div className="mx-5 mb-2 flex gap-3 rounded-xl bg-accent-soft/60 p-3 text-xs leading-relaxed text-muted">
          <HardDrive className="mt-0.5 size-4 shrink-0 text-accent" />
          <p>
            There are no accounts. Your watchlist and settings live in this browser&apos;s local storage on this device. They survive restarts,
            but not clearing site data or switching browsers — use export/import to move them.
          </p>
        </div>
        <Row title="Export" desc="Download your watchlist and settings as a JSON backup file.">
          <Button onClick={exportData}>
            <Download className="size-4" /> Export backup
          </Button>
        </Row>
        <Row title="Import" desc="Restore from a backup file. This replaces your current watchlist.">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importData(f);
              e.target.value = "";
            }}
          />
          <Button onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Import backup
          </Button>
        </Row>
        <Row title="Clear all data" desc="Remove your watchlist, settings and history from this browser.">
          {confirmClear ? (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmClear(false)}>Cancel</Button>
              <Button variant="danger" onClick={clearAll}>Yes, clear everything</Button>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setConfirmClear(true)}>
              <Trash2 className="size-4" /> Clear data
            </Button>
          )}
        </Row>
      </Card>

      <Card>
        <CardHeader title="Data sources" />
        <ul className="space-y-3 px-5 pb-5 text-sm text-muted">
          <li>
            <span className="font-medium text-fg">Finnhub</span> — prices, company profiles, key metrics, search and news. Prices refresh every minute while a page is open.
          </li>
          <li>
            <span className="font-medium text-fg">Twelve Data</span> — historical prices for charts and indicators.
          </li>
          <li>
            <span className="font-medium text-fg">Alpha Vantage</span> — top gainers, losers and most active (published for the latest completed session on the free plan).
          </li>
          <li className="text-xs text-subtle">
            All data comes from free plans and may be delayed. Indices are shown through tracking ETFs (SPY, QQQ, DIA, IWM). Nothing here is investment advice.
          </li>
        </ul>
      </Card>
    </div>
  );
}
