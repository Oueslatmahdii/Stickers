"use client";

import { useState } from "react";
import { IndexCards } from "@/components/home/index-cards";
import { MarketChart } from "@/components/home/market-chart";
import { MarketStatusPill } from "@/components/home/market-status";
import { Movers } from "@/components/home/movers";
import { SetupBanner } from "@/components/home/setup-banner";
import { WatchlistPreview } from "@/components/home/watchlist-preview";
import { NewsList } from "@/components/common/news-list";
import { Freshness } from "@/components/common/freshness";
import { Card, CardHeader } from "@/components/common/ui";
import { useMarketNews } from "@/lib/client/api";
import { useHydrated } from "@/lib/storage/local-store";

/** Today's date in New York (rendered after hydration so server and client agree). */
function Today() {
  const hydrated = useHydrated();
  if (!hydrated) return <>&nbsp;</>;
  return <>{new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" }).format(new Date())}</>;
}

export function HomeView() {
  const [index, setIndex] = useState("SPY");
  const news = useMarketNews();

  return (
    <div>
      <SetupBanner />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-subtle">
            <Today />
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-[28px]">Market overview</h1>
        </div>
        <MarketStatusPill />
      </div>

      <IndexCards selected={index} onSelect={setIndex} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MarketChart symbol={index} onSymbol={setIndex} />
        </div>
        <WatchlistPreview />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Movers />
        </div>
        <Card className="self-start">
          <CardHeader title="Market news" subtitle="Latest headlines" action={<Freshness meta={news.data?.meta} />} />
          <NewsList query={news} limit={7} />
        </Card>
      </div>
    </div>
  );
}
