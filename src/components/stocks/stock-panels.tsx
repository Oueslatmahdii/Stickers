"use client";

import { Building2, ExternalLink, Globe } from "lucide-react";
import type { Snapshot } from "@/types/market";
import { DASH, fmtCompact, fmtMoneyCompact, fmtNumber, fmtPercent, fmtPrice } from "@/lib/utils/format";
import { RangeBar } from "@/components/common/range-bar";
import { Card, CardHeader, InfoTip, cx } from "@/components/common/ui";

function Stat({ label, value, help, tone }: { label: string; value: React.ReactNode; help?: string; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-xs text-muted">
        {label}
        {help && <InfoTip text={help} />}
      </dt>
      <dd className={cx("num mt-1 truncate text-[15px] font-semibold text-fg", tone === "up" && "text-up", tone === "down" && "text-down")}>
        {value}
      </dd>
    </div>
  );
}

export function KeyStats({ data }: { data: Snapshot }) {
  const q = data.quote;
  const f = data.fundamentals;
  const cur = data.profile?.currency ?? "USD";
  return (
    <Card>
      <CardHeader title="Key statistics" />
      <div className="grid gap-5 px-5 pb-5 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs text-muted">Day range</p>
          <RangeBar low={q?.low ?? null} high={q?.high ?? null} value={q?.price ?? null} />
        </div>
        <div>
          <p className="mb-2 flex items-center gap-1 text-xs text-muted">
            52-week range <InfoTip text="The lowest and highest prices over the past 12 months." />
          </p>
          <RangeBar low={f?.week52Low ?? null} high={f?.week52High ?? null} value={q?.price ?? null} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border px-5 py-5 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="Previous close" value={fmtPrice(q?.previousClose, cur)} help="The price at the end of the last trading day." />
        <Stat label="Open" value={fmtPrice(q?.open, cur)} help="The first traded price of today's session." />
        <Stat label="Day high" value={fmtPrice(q?.high, cur)} />
        <Stat label="Day low" value={fmtPrice(q?.low, cur)} />
        <Stat label="Market cap" value={fmtMoneyCompact(data.profile?.marketCap)} help="Total market value of all shares: share price × shares outstanding." />
        <Stat label="Avg. volume (10D)" value={fmtCompact(f?.avgVolume10d)} help="Average number of shares traded per day over the last 10 trading days." />
        <Stat label="P/E ratio (TTM)" value={fmtNumber(f?.peRatio, 2)} help="Price divided by the last 12 months of earnings per share. Tells you how much investors pay for $1 of profit." />
        <Stat label="EPS (TTM)" value={f?.eps != null ? fmtPrice(f.eps, cur) : DASH} help="Earnings per share: net profit over the last 12 months divided by the number of shares." />
        <Stat label="Beta" value={fmtNumber(f?.beta)} help="How much the stock tends to move compared with the overall market. 1.0 = same as the market; 1.5 = 50% more volatile." />
        <Stat label="Dividend yield" value={fmtPercent(f?.dividendYield, 2, false)} help="Annual dividends paid per share, as a percentage of the current share price." />
        <Stat label="Shares outstanding" value={fmtCompact(data.profile?.sharesOutstanding)} />
        <Stat label="Currency" value={cur} />
      </dl>
    </Card>
  );
}

export function FundamentalsPanel({ data }: { data: Snapshot }) {
  const f = data.fundamentals;
  if (!f) {
    return (
      <Card>
        <CardHeader title="Financial health" subtitle="Fundamental ratios" />
        <p className="px-5 pb-6 text-sm text-muted">Fundamental data isn&apos;t available for this ticker (common for ETFs and funds).</p>
      </Card>
    );
  }
  const pct = (v: number | null) => fmtPercent(v, 1, false);
  const tone = (v: number | null) => (v == null ? undefined : v >= 0 ? "up" : "down");
  return (
    <Card>
      <CardHeader title="Financial health" subtitle="Trailing twelve months (TTM) unless noted · Finnhub" />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 pb-5 sm:grid-cols-3">
        <Stat label="Gross margin" value={pct(f.grossMargin)} help="Revenue left after the direct cost of making products. Higher = more pricing power." />
        <Stat label="Operating margin" value={pct(f.operatingMargin)} help="Profit from core operations as a % of revenue, before interest and taxes." />
        <Stat label="Net margin" value={pct(f.netMargin)} tone={tone(f.netMargin)} help="Final profit as a % of revenue, after all expenses and taxes." />
        <Stat label="Return on equity" value={pct(f.roe)} tone={tone(f.roe)} help="Profit generated for each $1 of shareholders' money. Higher means capital is used efficiently." />
        <Stat label="Revenue growth (YoY)" value={fmtPercent(f.revenueGrowthYoY, 1)} tone={tone(f.revenueGrowthYoY)} help="How much revenue grew compared with the same period a year earlier." />
        <Stat label="EPS growth (YoY)" value={fmtPercent(f.epsGrowthYoY, 1)} tone={tone(f.epsGrowthYoY)} help="How much earnings per share grew compared with a year earlier." />
        <Stat label="Debt / equity" value={fmtNumber(f.debtToEquity)} help="Total debt divided by shareholders' equity (latest quarter). Higher means more reliance on borrowing." />
        <Stat label="Current ratio" value={fmtNumber(f.currentRatio)} help="Short-term assets ÷ short-term debts. Above 1 means the company can cover bills due within a year." />
        <Stat label="Price / book" value={fmtNumber(f.priceToBook)} help="Share price compared with the company's net assets per share." />
        <Stat label="Price / sales" value={fmtNumber(f.priceToSales)} help="Market cap divided by yearly revenue. Useful for companies that don't make a profit yet." />
        <Stat label="Revenue / share" value={fmtNumber(f.revenuePerShare)} help="Yearly revenue divided by the number of shares." />
      </dl>
    </Card>
  );
}

export function AboutPanel({ data }: { data: Snapshot }) {
  const p = data.profile;
  const rows: [string, React.ReactNode][] = [
    ["Industry", p?.industry ?? DASH],
    ["Exchange", p?.exchange ?? DASH],
    ["Country", p?.country ?? DASH],
    ["IPO date", p?.ipo ? new Date(p.ipo + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : DASH],
  ];
  return (
    <Card>
      <CardHeader title="About" />
      {!p ? (
        <p className="px-5 pb-5 text-sm text-muted">Company profile isn&apos;t available for this ticker (common for ETFs and funds).</p>
      ) : (
        <div className="px-5 pb-5">
          <dl className="divide-y divide-border">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium text-fg">{v}</dd>
              </div>
            ))}
          </dl>
          {p.website && (
            <a
              href={p.website}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              <Globe className="size-4" /> {p.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              <ExternalLink className="size-3" />
            </a>
          )}
          <p className="mt-4 flex gap-2 rounded-lg bg-surface-2 p-3 text-xs leading-relaxed text-subtle">
            <Building2 className="mt-0.5 size-3.5 shrink-0" />
            A business description and headquarters address aren&apos;t included in the free data plan, so they aren&apos;t shown.
          </p>
        </div>
      )}
    </Card>
  );
}
