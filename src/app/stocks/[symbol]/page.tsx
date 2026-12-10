"use client";

import { useParams } from "next/navigation";
import { StockView } from "./stock-view";

export default function StockPage() {
  const params = useParams<{ symbol: string }>();
  const symbol = decodeURIComponent(params.symbol ?? "").toUpperCase();
  // key: reset all per-stock UI state when navigating between tickers.
  return <StockView key={symbol} symbol={symbol} />;
}
