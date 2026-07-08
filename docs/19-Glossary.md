# 19 — Glossary

## Purpose of this document
Plain-English explanations of every technical and trading term used
elsewhere in this documentation.

---

## General software terms

- **API (Application Programming Interface)** — A way for two pieces of
  software to communicate with each other, usually by sending structured
  requests over the internet and getting structured responses back.
- **Backend** — The part of an application that runs on a server, out of
  view of the user (handling data, business logic, and security). PipDoctor
  has none — see [05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md).
- **Frontend** — The part of an application the user actually sees and
  interacts with in their browser. PipDoctor is entirely frontend.
- **Component** — A reusable, self-contained piece of a user interface (in
  React, a JavaScript function that returns what a piece of the page should
  look like).
- **Hook** — In React, a function starting with `use` that lets a component
  manage state or side effects (like fetching data) in a reusable way.
- **State** — Data that can change over time and causes the UI to
  re-render when it does (e.g. which tab is currently selected).
- **Environment variable** — A configuration value (often a secret, like an
  API key) kept outside the actual code, typically in a `.env` file. See
  [13-Environment-Variables.md](./13-Environment-Variables.md).
- **Build tool** — Software that converts source code written for
  developers (like JSX) into files a browser can actually run. This
  project uses Vite.
- **`localStorage`** — A small storage space built into every web browser
  that a website can use to save data on the user's own machine, without
  any server involved.
- **JSON** — A simple, widely-used text format for structuring data (e.g.
  `{"name": "EUR/USD", "price": 1.0845}`), used both by the Twelve Data API
  and by this app's own Journal storage.
- **XSS (Cross-Site Scripting)** — A security vulnerability where an
  attacker sneaks executable code into a page's content. React protects
  against this by default in most cases.
- **CI/CD (Continuous Integration / Continuous Deployment)** — Automated
  systems that test and publish code changes automatically. Not set up in
  this project.

## Forex / trading terms

- **Forex (foreign exchange)** — The market for trading one currency
  against another (e.g. Euros for US Dollars).
- **Pair** — A tradable combination of two currencies, like EUR/USD (Euro
  vs. US Dollar).
- **Pip** — The smallest standard price movement in forex, typically the
  4th decimal place (e.g. 0.0001) for most pairs, or the 2nd decimal
  (0.01) for pairs involving the Japanese Yen.
- **Candle / candlestick** — A way of showing price movement over a fixed
  time period (e.g. one hour) with four numbers: open, high, low, close.
- **OHLC** — Shorthand for Open, High, Low, Close — the four values that
  make up one candle.
- **Trend** — The general direction price has been moving (up, down, or
  sideways/neutral).
- **Support / Resistance** — Price levels where a currency pair has
  historically had trouble falling below (support) or rising above
  (resistance).
- **EMA (Exponential Moving Average)** — An average of recent prices that
  weights more recent prices more heavily, used to judge trend direction.
- **RSI (Relative Strength Index)** — An indicator (0–100) measuring
  whether a pair has recently been moving up or down more strongly,
  often used to judge momentum and spot potential reversals.
- **MACD (Moving Average Convergence Divergence)** — An indicator comparing
  two EMAs to help spot changes in momentum or trend.
- **ATR (Average True Range)** — A measure of how much a pair typically
  moves in a given period, used here to size stop-loss distances
  proportional to current volatility.
- **Fibonacci retracement** — A technique for identifying likely
  support/resistance levels based on specific percentages (most commonly
  61.8%) of a recent price swing.
- **Confluence** — In trading, multiple independent signals pointing the
  same direction at once — the more that agree, the stronger the case.
  This is the core concept behind PipDoctor's entire scoring system.
- **Swing high / swing low** — A local peak or trough in price, higher (or
  lower) than the candles immediately around it.
- **Double Top / Double Bottom** — A chart pattern of two similar peaks (or
  troughs) with a dip (or rise) between them, often signaling a reversal.
- **Head & Shoulders** — A chart pattern of three peaks where the middle one
  is highest, often signaling a trend reversal. "Inverse" is the same shape
  upside-down, for the opposite reversal.
- **Neckline** — The support or resistance level a Double Top/Bottom or
  Head & Shoulders pattern needs to break through to be considered
  "confirmed."
- **Triangle (ascending/descending/symmetrical)** — A chart pattern formed
  by converging or flat trendlines, often preceding a breakout in one
  direction.
- **Entry / Stop-loss / Take-profit** — The price to open a trade at, the
  price that closes it for a controlled loss if wrong, and the price that
  closes it for a planned profit if right.
- **Risk:Reward ratio** — How much potential profit is being sought relative
  to how much is being risked (e.g. 1:2.5 means risking 1 unit to potentially
  gain 2.5).
- **Position size / lot size** — How large a trade is, typically calculated
  from how much money you're willing to risk and how far away your
  stop-loss is.
- **NFP (Non-Farm Payrolls)** — A major monthly US economic report,
  released the first Friday of each month, that frequently causes large,
  fast currency moves.
- **FOMC (Federal Open Market Committee)** — The US Federal Reserve
  committee that sets interest rate policy; its scheduled decisions are
  among the highest-impact events for the US Dollar.
- **Spot forex** — The market for immediate currency exchange, as opposed
  to futures or options — this is the type of trading PipDoctor is built
  around, and the reason it has no reliable centralized trading volume
  data (unlike, say, a stock exchange).
