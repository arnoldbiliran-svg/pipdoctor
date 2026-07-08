# PipDoctor — AI Market Diagnostics

A confluence-scoring, judgment-generating forex dashboard. Pick a pair,
see its Vitals, an annotated Chart Read, a scored Confluence Panel, a
Diagnosis (bias + trade quality + suggested action + risk), and a
Prescription (entry/stop/target + position sizing).

Runs on simulated data by default. Flip the header toggle to **Live**
and it pulls real 1h candles from Twelve Data and computes every
signal (EMA trend, RSI, MACD, Fibonacci, support/resistance) from
them.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## Enable live data (optional)

1. Sign up for a free key at https://twelvedata.com/
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Paste your key into `.env`:
   ```
   VITE_TWELVE_DATA_API_KEY=your_actual_key
   ```
4. Restart `npm run dev` (Vite only reads `.env` on startup)
5. Click the **○ Demo** button in the header to switch it to **● Live**

Notes on live mode:
- Data is cached per pair for 60 seconds to stay well within the free
  tier's rate limit. Use the **Refresh** button to force a re-fetch.
- Spot forex has no reliable centralized volume and there's no free
  economic-calendar feed wired in, so "Volume spike" and "News risk"
  are honestly shown as unavailable/unknown in live mode rather than
  faked.
- If a fetch fails (bad key, rate limit, no internet), the app falls
  back to that pair's demo data and shows the error in the banner.

## Project structure

```
src/
  data/
    pairs.js                  mock market data + pair metadata (id/name/symbol)
    twelveDataClient.js        fetch() wrapper around the Twelve Data REST API
    macroEvents.js              hand-verified 2026 central bank + NFP calendar
  analysis/
    indicators.js              EMA / RSI / MACD / ATR (via `technicalindicators`)
    patterns.js                 swing high/low, Fibonacci, engulfing, divergence
    swingPoints.js               fractal pivot (swing high/low) detection
    chartPatterns.js             double top/bottom, head & shoulders, triangles
    buildLivePair.js            turns raw candles into the shared "pair" shape
    backtest.js                 bar-by-bar replay + win-rate-by-confidence report
    checkOutcome.js              resolves a pending journal entry against fresh candles
    newsRisk.js                  computes news risk level from the macro calendar
  hooks/
    useLiveMarketData.js        fetching, 60s caching, live/demo state
    useJournal.js                localStorage-backed trade journal
  engine/diagnosticEngine.js  scoring + judgment logic (the "brain")
  components/
    Header.jsx                 pair selector + live/demo toggle + pulse monitor
    NavTabs.jsx                  Diagnose / Journal / Backtest tab switcher
    StatusBanner.jsx            loading / error / last-updated feedback
    PulseMonitor.jsx            animated confidence "heartbeat"
    VitalsPanel.jsx             trend / momentum / confidence / S&R
    ChartRead.jsx               annotated SVG price chart
    ConfluencePanel.jsx         scored signal checklist
    DiagnosisReport.jsx         bias, star rating, action, risk, log button
    PrescriptionPanel.jsx       entry/stop/target + position sizing
    JournalPanel.jsx             logged setups + outcome tracking
    BacktestPanel.jsx            backtest controls + results
    Modal.jsx                     generic modal wrapper
    CandlestickChart.jsx          scrollable OHLC candlestick view
    Disclaimer.jsx
  App.jsx
  main.jsx
  index.css
```

Mock and live data both get funneled into the exact same object shape
(`{ id, name, price, trend, momentum, supportPrice, resistancePrice,
fib618, confluences, entry, stop, target, closes, ... }`), so every
component downstream is data-source-agnostic.

## Chart pattern detection

The confluence checklist now includes a real geometric pattern
detector — not a hand-set flag. `src/analysis/chartPatterns.js` finds
swing highs/lows (fractal pivots) and checks them for:

- **Double Top / Double Bottom** — two similar peaks/troughs with a
  neckline between them
- **Head & Shoulders / Inverse Head & Shoulders** — a higher (or
  lower) middle peak/trough flanked by two similar shoulders
- **Ascending / Descending / Symmetrical Triangle** — converging or
  flat trendlines across recent swing points

Each pattern is either **forming** (not yet broken its neckline/
trendline) or **confirmed** (price has closed through it). It only
adds to the confidence score when confirmed *and* aligned with the
current trend direction — a confirmed pattern pointing the other way
is still shown, just doesn't count toward the score. View it visually
(connected pivot points + neckline, in purple) in the candlestick
modal, alongside a plain-language description.

This runs in both Live and Demo mode, since it only needs candle
history, which demo pairs already have.

Honest limitations: this is real geometry, not a hardcoded flag — but
it's still a heuristic. It doesn't weigh volume-at-breakout, doesn't
know about broader market structure beyond the visible candle window,
and pattern-matching tolerances (how "similar" two peaks need to be)
are hand-picked, not backtested. Test it on the Backtest tab like
everything else before trusting it.

## News risk

"News risk" is no longer a placeholder — it's computed from a real,
hand-verified 2026 calendar of the highest-impact scheduled forex
events: Federal Reserve, ECB, Bank of England, and Bank of Japan rate
decisions, plus US Non-Farm Payrolls (always the first Friday of the
month, computed rather than hardcoded). This needs no API key and
can't rate-limit or go down, since these dates are public knowledge
published months in advance by the central banks themselves. It also
works in **Demo** mode, since it only depends on the current date, not
on price data.

Risk levels:
- **High** — within 3 hours of a matching event
- **Medium** — within 24 hours of a matching event
- **Low** — nothing nearby; shows the next upcoming event instead

Honest limitations:
- Covers scheduled central bank decisions and NFP only — **not**
  CPI/GDP/PMI releases (their exact dates aren't fixed far enough in
  advance to hardcode reliably), central bank speeches, or surprise
  geopolitical events, any of which can move forex just as much
- The calendar (`src/data/macroEvents.js`) is hand-entered for 2026
  and needs a manual update for 2027
- Event times are pre-converted to UTC accounting for each region's
  DST, at hour-level precision — good enough for a risk window, not
  to-the-minute

## Journal

Click **"+ Log this setup"** on any diagnosis (mock or live) to save a
snapshot — pair, bias, confidence, active signals, entry/stop/target —
to your browser's local storage. Come back to the **Journal** tab
later and mark each one **Win / Loss / Breakeven** once you know the
outcome. The panel tallies your real win rate as you go.

This is how the confidence score earns trust over time, instead of
being taken on faith.

Once you've logged some setups, use **"Check pending entries"** on the
Journal tab — it fetches fresh candles for each pending entry's pair
and automatically marks it Win or Loss if price has touched the
target or stop since it was logged (whichever came first). This only
works for entries logged while in **Live** mode, since demo entries
have no real price history to check against. Still-unresolved setups
are simply left as pending.

## Backtest

The **Backtest** tab replays the exact same diagnostic engine
bar-by-bar over real historical candles: at each point it only uses
data that would have existed at that moment (no lookahead), and if a
signal fires it walks forward to see whether price hit the target or
the stop first.

Results include an overall win rate and a **win rate by confidence
bucket** breakdown — the real test of whether the scoring model means
anything. If win rate doesn't clearly climb with confidence, that's a
concrete signal the point weights in `diagnosticEngine.js` need
rework, not a bug in the backtest.

Limitations worth knowing:
- No spread, slippage, or commission is modeled
- Only one trade is "open" at a time (a new signal is ignored until
  the previous one resolves)
- Entry is assumed to fill exactly at the signal candle's close
- 1h timeframe only, single-timeframe trend (no higher-timeframe
  confirmation)

## Candlestick view

Click **"Open candlestick view"** below the chart on the Diagnose tab
to pop open a full OHLC candlestick chart in a modal — horizontally
scrollable, with EMA20/EMA50 overlaid and the same support/resistance/
Fibonacci/entry/stop/target lines as the compact chart, plus a list of
exactly which signals were active in the current diagnosis. Works in
both Live and Demo mode (demo pairs get a deterministic synthetic
candle history generated just for this view).

## Where to take it next

- Real chart-pattern detection (double top/bottom, H&S, triangles) —
  `src/analysis/patterns.js` is the place to grow this.
- Multi-timeframe trend alignment (currently EMA20/50 on one timeframe;
  fetching a higher timeframe too would make "trend alignment" more
  meaningful).
- Backtest the confluence weights in `diagnosticEngine.js` against
  real historical outcomes instead of the current hand-set values.
- An economic calendar feed for real "News risk", and a tick-volume
  proxy if your broker/data plan provides one.

## Disclaimer

Educational tool, simulated data, not financial advice.
