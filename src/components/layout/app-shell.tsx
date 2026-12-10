"use client";

import { LayoutDashboard, Monitor, Moon, Search, Settings, Star, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { useSearchDialog } from "@/components/search/search-dialog";
import { cx } from "@/components/common/ui";
import { useHydrated } from "@/lib/storage/local-store";
import { useWatchlist } from "@/lib/storage/watchlist";

const NAV = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-fg">
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 17l5-5 4 3 8-9" />
          <path d="M15 6h5v5" />
        </svg>
      </span>
      <span className="text-[15px]">S-Tickers</span>
    </Link>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();
  const order = ["light", "dark", "system"] as const;
  const current = hydrated ? ((theme as (typeof order)[number]) ?? "system") : "system";
  const Icon = current === "light" ? Sun : current === "dark" ? Moon : Monitor;
  const next = order[(order.indexOf(current) + 1) % order.length];
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${current}. Switch to ${next}.`}
      title={`Theme: ${current}`}
      className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  );
}

function SearchTrigger({ className }: { className?: string }) {
  const { open } = useSearchDialog();
  return (
    <button
      type="button"
      onClick={open}
      className={cx(
        "flex h-9 items-center gap-2 rounded-lg border border-border bg-surface-2/60 px-3 text-sm text-subtle transition-colors hover:border-border-strong hover:text-muted",
        className,
      )}
    >
      <Search className="size-4" aria-hidden />
      <span className="flex-1 text-left">Search stocks…</span>
      <kbd className="hidden rounded border border-border bg-surface px-1.5 font-sans text-[11px] text-subtle lg:inline">Ctrl K</kbd>
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const isActive = useActive();
  const { open } = useSearchDialog();
  const items = useWatchlist();
  const hydrated = useHydrated();

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cx(
                  "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive(href) ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
                )}
              >
                {label}
                {href === "/watchlist" && hydrated && items.length > 0 && (
                  <span className="num ml-1.5 rounded-full bg-accent-soft px-1.5 text-[11px] font-semibold text-accent">{items.length}</span>
                )}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SearchTrigger className="hidden w-64 sm:flex lg:w-80" />
            <button
              type="button"
              onClick={open}
              aria-label="Search stocks"
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg sm:hidden"
            >
              <Search className="size-[18px]" />
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-28 sm:px-6 md:pb-12">
        {children}
      </main>

      <footer className="hidden border-t border-border md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-subtle">
          <p>
            Market data from Finnhub, Twelve Data and Alpha Vantage. Prices may be delayed. Not investment advice.
          </p>
          <p>
            Charts by{" "}
            <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              TradingView Lightweight Charts™
            </a>
          </p>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV.slice(0, 2).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cx("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium", isActive(href) ? "text-accent" : "text-subtle")}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
          <button type="button" onClick={open} className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-subtle">
            <Search className="size-5" aria-hidden />
            Search
          </button>
          {NAV.slice(2).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cx("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium", isActive(href) ? "text-accent" : "text-subtle")}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
