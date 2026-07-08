# 00 — Project Overview

## Purpose of this document
A plain-English introduction to PipDoctor for anyone opening this project for the
first time — including people with no programming background.

---

## What PipDoctor is

PipDoctor is a web application that helps a forex (foreign exchange currency)
trader organize their analysis of a currency pair — like EUR/USD or USD/JPY —
into a single, structured "diagnosis," styled around a medical-checkup metaphor:

- **Vitals** — trend, momentum, confidence score, support/resistance, news risk
- **Chart Read** — an annotated price chart
- **Confluence Panel** — a scored checklist of technical signals
- **Diagnosis** — a bias (Bullish/Bearish/Neutral), a star rating, a suggested
  action, and a risk level
- **Prescription** — a suggested entry, stop-loss, take-profit, and position size

Three additional tools close the loop between *making* a call and *learning
from it*:

- **Journal** — record a diagnosis, then mark it Win/Loss/Breakeven later
  (or let the app auto-check the outcome against real price data)
- **Backtest** — replay the same scoring logic against real historical
  candles to see whether the confidence score has actually meant anything
- **Live/Demo toggle** — use real market data (via the Twelve Data API) or
  a built-in simulated dataset with no setup required

## Who it's for

A single retail trader (this was built for one person's personal use, not as a
commercial multi-user product) who wants:

1. A repeatable way to check the same set of technical factors every time
   before making a trade decision
2. A record of what they predicted vs. what actually happened
3. A way to sanity-check whether their scoring approach is any good, using
   real historical data, before trusting it with real money

## What problem this solves

Most beginner/intermediate retail traders analyze charts inconsistently —
checking different things on different days, with no record of whether their
read was right. PipDoctor forces a **consistent checklist** every time, and
then — critically — gives the trader tools to **measure whether that
checklist actually works**, rather than trusting it on faith.

## What this is *not*

To set expectations correctly:

- It is **not** a broker, and it cannot place real trades
- It is **not** licensed financial advice, and the app says so on every screen
- It is **not** a guaranteed-profitable trading signal service — the
  confidence score is a hand-weighted checklist, not a statistically
  validated model (see [18-Future-Roadmap.md](./18-Future-Roadmap.md) for
  how that could change)
- It has **no backend server, no database, and no user accounts** — see
  [05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md) for why,
  and what's used instead

## High-level workflow

```mermaid
flowchart LR
    A[Pick a currency pair] --> B{Live or Demo?}
    B -->|Live| C[Fetch real candles<br/>from Twelve Data]
    B -->|Demo| D[Use built-in<br/>simulated candles]
    C --> E[Run analysis engine:<br/>trend, RSI, MACD, Fibonacci,<br/>support/resistance, chart patterns,<br/>news calendar]
    D --> E
    E --> F[Confluence Panel:<br/>scored checklist]
    F --> G[Diagnosis:<br/>bias, stars, action, risk]
    G --> H[Prescription:<br/>entry / stop / target / position size]
    G --> I[Optional: Log to Journal]
    I --> J[Later: check outcome<br/>Win / Loss / Breakeven]
    J --> K[Backtest tab: replay engine<br/>over history, see real win rate]
    K -->|Feedback loop| E
```

## Business objective

This was built iteratively, feature by feature, in direct response to what
the person using it asked for next — there was no upfront product spec. The
implicit objective has been: **help one trader build and validate their own
trading-decision checklist**, with each new feature (live data, journal,
backtesting, real pattern detection, real news-event awareness) added to
close a specific gap the person identified in the previous version.

## Where to go next

- [01-Project-Philosophy.md](./01-Project-Philosophy.md) — the design and
  coding decisions behind the app, and why
- [02-Tech-Stack.md](./02-Tech-Stack.md) — every technology used, explained
  simply
- [04-Frontend.md](./04-Frontend.md) — how the app is actually built
- [11-Installation-Guide.md](./11-Installation-Guide.md) — to run it yourself
