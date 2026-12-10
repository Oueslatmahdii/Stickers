"use client";

import { useQuery } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";

interface Health {
  finnhub: boolean;
  twelveData: boolean;
  alphaVantage: boolean;
}

const PROVIDERS = [
  { key: "finnhub", name: "Finnhub", env: "FINNHUB_API_KEY", url: "https://finnhub.io/register", use: "prices, search, company data, news" },
  { key: "twelveData", name: "Twelve Data", env: "TWELVE_DATA_API_KEY", url: "https://twelvedata.com/register", use: "charts & price history" },
  { key: "alphaVantage", name: "Alpha Vantage", env: "ALPHA_VANTAGE_API_KEY", url: "https://www.alphavantage.co/support/#api-key", use: "top gainers & losers" },
] as const;

/** Shown only when the site owner hasn't configured one or more free API keys. */
export function SetupBanner() {
  const { data } = useQuery({
    queryKey: ["health"],
    queryFn: async () => (await fetch("/api/health")).json() as Promise<Health>,
    staleTime: Infinity,
  });
  if (!data) return null;
  const missing = PROVIDERS.filter((p) => !data[p.key]);
  if (missing.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl border border-warn/30 bg-warn-soft p-4 sm:p-5">
      <div className="flex gap-3">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-warn" aria-hidden />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-fg">Connect the free data providers</p>
          <p className="mt-1 text-muted">
            Add these free API keys to <code className="rounded bg-surface px-1 py-0.5 text-xs">.env.local</code>, then restart the dev server:
          </p>
          <ul className="mt-2 space-y-1">
            {missing.map((p) => (
              <li key={p.key} className="text-muted">
                <a href={p.url} target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
                  {p.name}
                </a>{" "}
                → <code className="rounded bg-surface px-1 py-0.5 text-xs">{p.env}</code> <span className="text-subtle">({p.use})</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
