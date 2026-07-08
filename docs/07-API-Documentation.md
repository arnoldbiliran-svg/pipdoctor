# 07 — API Documentation

## Purpose of this document
PipDoctor has no internal REST/GraphQL API of its own (no backend — see
[05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md)). This
document instead covers two things: the **one external API** the app calls,
and the **internal JavaScript function "API"** — the exported functions each
module offers to the rest of the codebase, documented the same way a REST
endpoint would be.

---

## External API: Twelve Data

### `GET /time_series`

**Base URL:** `https://api.twelvedata.com`
**Full docs:** https://twelvedata.com/docs
**Used from:** `src/data/twelveDataClient.js`, function `fetchCandles()`

| Parameter | Example | Description |
|---|---|---|
| `symbol` | `EUR/USD` | The currency pair, in Twelve Data's slash format |
| `interval` | `1h` | Candle size — PipDoctor always uses `1h` |
| `outputsize` | `200` | How many candles to return (PipDoctor requests 200 for live diagnosis, up to 800 for backtesting) |
| `apikey` | *(from `.env`)* | Your personal Twelve Data API key |

**Example request:**
```
GET https://api.twelvedata.com/time_series?symbol=EUR/USD&interval=1h&outputsize=200&apikey=YOUR_KEY
```

**Example response (abbreviated):**
```json
{
  "meta": { "symbol": "EUR/USD", "interval": "1h" },
  "values": [
    { "datetime": "2026-07-06 14:00:00", "open": "1.14330", "high": "1.14410", "low": "1.14280", "close": "1.14380", "volume": "0" },
    { "datetime": "2026-07-06 13:00:00", "open": "1.14250", "high": "1.14340", "low": "1.14210", "close": "1.14330", "volume": "0" }
  ],
  "status": "ok"
}
```
Note: Twelve Data returns candles **newest-first**. `fetchCandles()` reverses
this to chronological order before returning it, since every downstream
calculation (indicators, pattern detection) assumes oldest-to-newest order.

**Error response example:**
```json
{ "code": 401, "message": "Invalid apikey.", "status": "error" }
```

**Authentication required:** Yes — a free personal API key, sent as a query
parameter (not a header). See
[13-Environment-Variables.md](./13-Environment-Variables.md) for how to
obtain and configure one.

**Error handling:** `fetchCandles()` throws a custom `MarketDataError` for
any of: missing API key, network failure, an error response from Twelve
Data (bad key, rate limit exceeded), or an empty result set. Every caller
catches this and either shows the message in the UI or falls back to demo
data.

---

## Internal function reference

These aren't network endpoints — they're the exported JavaScript functions
each module provides. Documented here in the same spirit as an API
reference, since they're the actual "contract" between different parts of
the codebase.

### `src/data/twelveDataClient.js`
| Export | Signature | Description |
|---|---|---|
| `fetchCandles` | `(symbol, interval = "1h", outputSize = 200) => Promise<Candle[]>` | Fetches and normalizes candle data. See above. |
| `MarketDataError` | `class extends Error` | Custom error type with a `.code` field, thrown by `fetchCandles`. |

### `src/analysis/indicators.js`
| Export | Signature | Description |
|---|---|---|
| `ema` | `(closes, period) => number[]` | Exponential moving average. |
| `rsi` | `(closes, period = 14) => number[]` | Relative Strength Index. |
| `macd` | `(closes) => {MACD, signal, histogram}[]` | MACD with standard 12/26/9 settings. |
| `atr` | `(candles, period = 14) => number[]` | Average True Range (volatility measure), used for stop-distance sizing. |
| `last` | `(arr) => any` | Small helper returning an array's final element. |

### `src/analysis/patterns.js`
| Export | Signature | Description |
|---|---|---|
| `findSwing` | `(candles, lookback = 50, excludeRecent = 2) => {swingHigh, swingLow, directionUp}` | Finds the highest high and lowest low in a recent window. |
| `fib618` | `(swingHigh, swingLow, directionUp) => number` | Computes the 61.8% Fibonacci retracement level of a swing. |
| `isNear` | `(price, level, tolerancePct = 0.0015) => boolean` | Is `price` within a percentage tolerance of `level`? |
| `recentEngulfing` | `(candles, lookback = 3) => "bullish"\|"bearish"\|null` | Detects a bullish/bearish engulfing candle pattern. |
| `detectRsiDivergence` | `(closes, rsiValues, lookback = 10) => "bullish"\|"bearish"\|null` | Simplified price-vs-RSI divergence check. |

### `src/analysis/swingPoints.js`
| Export | Signature | Description |
|---|---|---|
| `findSwingPoints` | `(candles, leftBars = 3, rightBars = 3) => SwingPoint[]` | Fractal pivot detection — the basis for chart pattern recognition. |

### `src/analysis/chartPatterns.js`
| Export | Signature | Description |
|---|---|---|
| `detectPattern` | `(candles, leftBars = 3, rightBars = 3) => Pattern\|null` | Runs all pattern detectors (double top/bottom, head & shoulders, triangles) and returns the most recent match. |

### `src/analysis/newsRisk.js`
| Export | Signature | Description |
|---|---|---|
| `getNewsRisk` | `(id, now = new Date()) => {level, label, nextEvent}` | Computes news risk for a pair from the macro calendar. |

### `src/analysis/buildLivePair.js`
| Export | Signature | Description |
|---|---|---|
| `buildLivePair` | `(id, name, candles) => Pair` | The central function — combines every analysis module into one "pair" object matching the shape every UI component expects. |

### `src/analysis/backtest.js`
| Export | Signature | Description |
|---|---|---|
| `runBacktest` | `(candles, id, name, options) => {trades, summary}` | Replays `buildLivePair` + `diagnose` bar-by-bar over history. `options.confidenceThreshold` (default 50) and `options.maxHoldBars` (default 80) are configurable. |

### `src/analysis/checkOutcome.js`
| Export | Signature | Description |
|---|---|---|
| `resolveOutcome` | `(entry, candles) => {outcome, closePrice, closedAt}\|null` | Checks whether a journal entry's target/stop has been hit since it was logged. |

### `src/engine/diagnosticEngine.js`
| Export | Signature | Description |
|---|---|---|
| `diagnose` | `(pair) => {confidence, bias, stars, action, riskLevel, explanation, active}` | Turns a pair's confluences into the final diagnosis. |
| `calcPositionSize` | `({accountSize, riskPercent, stopPips, pipValuePerLot}) => {maxLoss, lotSize}` | Position-size calculator used in the Prescription panel. |
| `calcRR` | `(entry, stop, target) => number` | Computes the risk:reward ratio. |

### `src/data/macroEvents.js`
| Export | Signature | Description |
|---|---|---|
| `macroEvents` | `Array` | Hardcoded 2026 central bank decision dates. |
| `getNfpDates` | `(year) => Event[]` | Computes NFP dates (first Friday of each month) for a given year. |

### `src/hooks/useLiveMarketData.js` and `src/hooks/useJournal.js`
Documented in [04-Frontend.md](./04-Frontend.md) under State Management,
since these are React hooks rather than plain functions.
