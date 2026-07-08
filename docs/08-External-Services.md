# 08 — External Services

## Purpose of this document
Documents every third-party service PipDoctor depends on. There is exactly
one.

---

## Twelve Data

**What it is:** A market data provider offering stocks, forex, and crypto
price data through a REST API.

**Why it was chosen:** Of the options considered (Twelve Data, Alpha
Vantage, OANDA, Polygon.io), Twelve Data had the most generous free tier and
the simplest setup for a personal project — no broker account required
(unlike OANDA), and a much better rate limit than Alpha Vantage's free tier.

**What it's used for:** Fetching hourly (`1h`) OHLC (open/high/low/close)
candle data for four currency pairs: EUR/USD, GBP/USD, USD/JPY, AUD/USD.
This is the *only* thing it's used for — no news, no fundamentals, no
account/broker features.

**Cost:** Free tier, as configured. TBC on exact current rate limits (these
are set by Twelve Data and can change — check
https://twelvedata.com/pricing for the current free-tier terms before
relying on it heavily).

**Rate limit handling:** PipDoctor caches each pair's fetched data for 60
seconds client-side (`useLiveMarketData.js`) specifically to avoid hammering
the free tier. The Backtest tab, which requests larger candle counts (up to
800), is a manual action (not automatic/polling) for the same reason.

**Authentication:** A personal API key, obtained by creating a free account
at https://twelvedata.com and copying the key from the account dashboard.
See [13-Environment-Variables.md](./13-Environment-Variables.md) for setup.

**Usage flow:**
```mermaid
sequenceDiagram
    participant App
    participant TD as Twelve Data API
    App->>App: Check 60s cache for this pair
    alt Cache is fresh
        App->>App: Use cached data, skip network call
    else Cache is stale or forced refresh
        App->>TD: GET /time_series?symbol=...&interval=1h
        TD-->>App: Candle data (newest-first)
        App->>App: Reverse to chronological order, cache it
    end
```

**Failure handling:** Any error (invalid key, rate limit hit, network
failure, empty response) is caught, surfaced to the user in plain language
via the Status Banner, and the app falls back to that pair's demo data
rather than breaking.

**What Twelve Data is *not* used for:** No account data, no order placement,
no broker integration of any kind — PipDoctor cannot and does not place
trades. It only reads public market price history.

## Services explicitly *not* used

To be clear about the full picture — none of the following are part of this
project: authentication providers (Auth0, Firebase Auth, etc.), email
services, push/SMS notification services, analytics (Google Analytics,
Mixpanel, etc.), error monitoring (Sentry, etc.), or any AI/LLM API at
runtime. See [02-Tech-Stack.md](./02-Tech-Stack.md) for the full stack
inventory.

## The economic calendar — a deliberate non-service

News-risk detection (see [09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md))
does **not** call any external calendar API. Central bank meeting dates and
US Non-Farm Payrolls timing are public knowledge published months in
advance and don't change, so they're hardcoded in `src/data/macroEvents.js`
instead — verified once during development (July 2026) directly against
the Federal Reserve, ECB, Bank of England, and Bank of Japan's own
published schedules. This needs a manual update for future years and does
**not** cover CPI/GDP/PMI releases or unscheduled events — stated plainly in
the app's own documentation and disclaimers.
