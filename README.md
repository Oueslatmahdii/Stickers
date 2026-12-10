# S-Tickers: US Stock Market Dashboard

A clean, fast dashboard for following the US stock market. See what the market is doing, build your own watchlist, and dig into any stock with interactive charts, technical indicators, key financial figures and news.

**No sign-up and no database.** Your watchlist and settings are saved privately in your own browser.

![Market overview](screenshot/home.png)

## What it does

### Market overview (home)
- The four major US indices (S&P 500, Nasdaq 100, Dow Jones, Russell 2000) with price, daily change and a trend line.
- A live "market open / closed / pre-market" indicator.
- An index performance chart with 1D, 5D, 1M, 6M, 1Y and 5Y views.
- Top gainers, losers and most active stocks.
- A preview of your watchlist and the latest market news.

### Watchlist
![Watchlist](screenshot/watchlist.png)
- Add any US stock or ETF in two clicks, using the search (press `Ctrl K` or `/`).
- Sort by any column, search, and filter by exchange, industry, price, daily change, market cap and P/E ratio.
- One-click quick filters: Gainers, Losers, Big movers, Near 52-week high/low.
- Choose which columns to show, switch to compact rows, reorder tickers, and export to CSV.
- Remove a ticker by mistake? An **Undo** button brings it back in the same position.

### Stock details
![Stock page](screenshot/stock1.png)
- Candlestick, line and area charts from 1 day up to the full history, with volume, zoom and pan.
- Eight technical indicators you can switch on and off (SMA 20/50/200, EMA 20, Bollinger Bands, VWAP, RSI, MACD), each explained in plain English.
- Key statistics and financial-health ratios, with a "?" tooltip explaining every term.
- Company info and the latest news.

![Key statistics and financial health](screenshot/stock2.png)

### Settings
![Settings](screenshot/settings.png)
- Light, dark or automatic theme.
- Default chart type and timeframe.
- Export, import or clear your saved data.

### Built with the user in mind
- Fully responsive: works on desktop, tablet and phone (with a mobile navigation bar).
- Helpful empty, loading and error states instead of blank screens.
- Keyboard-friendly search and accessible controls (labels, focus states, reduced-motion support).
- Every number shows where it came from and when it was updated. Missing data appears as "—", never as a fake zero.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, with a light/dark design system |
| Charts | TradingView Lightweight Charts |
| Data fetching | TanStack Query (caching, retries, background refresh) |
| Tables | TanStack Table |
| Validation | Zod (for saved browser data) |
| Storage | Browser `localStorage`, synced across tabs |
| Market data | Finnhub, Twelve Data and Alpha Vantage (free plans) |

## Running it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer) and free API keys.

**1. Install**
```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

**2. Add your free API keys**

Create a file named `.env.local` in the project folder (copy `.env.example` and fill it in):

```
FINNHUB_API_KEY=your-key
TWELVE_DATA_API_KEY=your-key
ALPHA_VANTAGE_API_KEY=your-key
```

| Provider | Used for | Get a free key |
| --- | --- | --- |
| Finnhub | prices, company data, search, news | [finnhub.io/register](https://finnhub.io/register) |
| Twelve Data | price history for charts | [twelvedata.com/register](https://twelvedata.com/register) |
| Alpha Vantage | top gainers and losers | [alphavantage.co](https://www.alphavantage.co/support/#api-key) |

Each key takes about a minute to get. Never share your keys or commit `.env.local`; it is already excluded from git.

**3. Start**
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

If a key is missing, the app still opens. It shows a setup message that says which part needs which key.

Other commands: `npm run build` (production build), `npm start` (run the build), `npm run lint`.

## How it works

```
Browser  ──►  Next.js API routes  ──►  Finnhub / Twelve Data / Alpha Vantage
(React)       (hide the API keys,      (free plans)
               cache and rate-limit)
```

- **API keys stay on the server.** The browser only talks to this app's own `/api` routes.
- **Smart caching.** Responses are cached on the server and shared, so the free plans' request limits are not used up. If a provider is down, the last good data is shown and clearly marked as saved.
- **Rate limits are respected.** Requests are queued below each provider's free limit, and the app retries gracefully.
- **Indicators are calculated in the browser** from the price history, so they cost no extra requests.

## Good to know about the free data

This project runs entirely on free data plans, which come with some limits. The app says so on screen wherever it applies.

- **Prices can be delayed** and are for information only, not live trading.
- **Indices are shown through ETFs** that track them (SPY, QQQ, DIA, IWM), because free plans don't include index values. Percentage moves are nearly identical.
- **Top movers** come from the most recent completed trading session, not a live scan. Warrants, units and stocks under $1 are hidden by default, and a checkbox shows them again.
- **The watchlist shows 10-day average volume** instead of today's volume, which the free plan doesn't include.
- **Company descriptions and headquarters** are not in the free data, so they aren't shown.

## Project structure

```
src/
├── app/            Pages (home, watchlist, stocks/[symbol], settings) and /api routes
├── components/     UI: charts, home, watchlist, stocks, search, shared parts
├── lib/
│   ├── server/     Data providers, caching, rate limiting
│   ├── client/     Data-fetching hooks
│   ├── storage/    Browser storage (watchlist, preferences)
│   └── calculations/  Technical indicators
├── config/         Index list and indicator descriptions
└── types/          Shared data types
```

## Disclaimer

For information and education only. Nothing here is investment advice.

Charts by [TradingView Lightweight Charts™](https://www.tradingview.com/).
