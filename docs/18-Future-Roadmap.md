# 18 — Future Roadmap

## Purpose of this document
Honest suggestions for where this project could go next, grouped by effort
and impact. None of this is committed or scheduled — it's a menu, not a
plan.

---

## Making the existing engine actually more trustworthy

This is arguably the highest-value work, since it directly serves the
project's own stated philosophy (see
[01-Project-Philosophy.md](./01-Project-Philosophy.md)) of making confidence
*earned*, not assumed:

- **Backtest the confluence point weights themselves.** Currently the
  points (20 for trend alignment, 15 for Fibonacci, etc.) are reasonable
  starting guesses, not derived from data. Running the Backtest tab across
  many historical windows and adjusting weights based on which signals
  actually correlate with wins would be a direct, meaningful improvement.
- **Multi-timeframe trend confirmation.** Trend is currently computed from
  a single 1-hour timeframe (EMA20/50). Fetching a higher timeframe (e.g.
  4-hour or daily) and requiring agreement between the two would make the
  "trend alignment" confluence genuinely stronger.
- **Refine the RSI divergence and engulfing-candle heuristics.** Both are
  currently simplified proxies (see
  [09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md)) — real
  divergence detection matching actual price/RSI swing pivots, and a
  broader set of reversal candle patterns, would be more accurate.
- **Model spread, slippage, and commission in the backtester.** Currently
  assumes perfect fills — real trading costs would lower every reported win
  rate somewhat.

## Data and news coverage

- **Add CPI/GDP/PMI to the news calendar.** Currently only central bank
  decisions and NFP are covered (see
  [08-External-Services.md](./08-External-Services.md)) — these other
  releases move forex markets too, but their exact dates aren't fixed far
  enough in advance to hardcode as reliably.
- **Update `macroEvents.js` for 2027+** once 2026 dates are exhausted.
- **Add more currency pairs and additional central banks** (e.g. RBA for
  AUD, which is currently not covered by the news-risk calendar).

## Features

- **Export the Journal** as a downloadable JSON or CSV file, both as a
  backup and to enable analysis outside the app.
- **Multi-timeframe candlestick view** — let the user switch the
  candlestick modal between 1h/4h/1day.
- **A dedicated "why is this Neutral" explainer** when confidence stays low,
  showing exactly which confluences would need to flip to change the
  verdict.

## If this ever needs to support more than one person

This is a genuine scope increase, not a small addition — it would require:

- A real backend (see [05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md))
- A real database, replacing `localStorage` (see
  [06-Data-Storage.md](./06-Data-Storage.md))
- User accounts and authentication (see
  [14-Security.md](./14-Security.md))
- A paid or higher-tier Twelve Data plan, and a server-side proxy so the API
  key is never exposed to end users' browsers

## Engineering hygiene

- **A real automated test suite** (Vitest pairs naturally with Vite) to
  formalize the ad-hoc synthetic-data testing already used throughout
  development (see [09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md))
- **TypeScript**, if the codebase grows meaningfully larger than it is today
- **Initialize version control** properly (see
  [10-Repository-Guidelines.md](./10-Repository-Guidelines.md)) — currently
  the single biggest process gap relative to the code quality already in
  place
