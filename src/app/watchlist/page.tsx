import type { Metadata } from "next";
import { WatchlistView } from "./watchlist-view";

export const metadata: Metadata = { title: "My watchlist" };

export default function WatchlistPage() {
  return <WatchlistView />;
}
