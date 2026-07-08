# 03 — Complete Folder Structure

## Purpose of this document
A map of every folder and file in the project, with a plain explanation of
what each one is for.

---

```
pipdoctor/
├── docs/                        ← This documentation package
├── index.html                   ← The single HTML page the whole app loads into
├── package.json                 ← Lists the project's name, scripts, and dependencies
├── package-lock.json            ← Exact locked versions of every installed dependency
├── vite.config.js               ← Configuration for the Vite build tool
├── .env                         ← Your personal API key (you create this; never committed/shared)
├── .env.example                 ← A template showing what .env should contain
├── .gitignore                   ← Tells Git to ignore node_modules, dist, and .env
├── README.md                    ← Quick-start instructions and feature summary
│
└── src/                         ← All application source code
    ├── main.jsx                 ← The entry point — mounts the React app into index.html
    ├── App.jsx                  ← The top-level component: holds tab state, wires everything together
    ├── index.css                ← All styling for the entire app (colors, layout, fonts)
    │
    ├── components/              ← Every visual piece of the UI (React components)
    │   ├── Header.jsx               Pair selector, Live/Demo toggle, pulse monitor
    │   ├── NavTabs.jsx               Diagnose / Journal / Backtest tab switcher
    │   ├── StatusBanner.jsx          Loading/error/last-updated banner (live mode)
    │   ├── PulseMonitor.jsx          Animated "heartbeat" reflecting confidence
    │   ├── VitalsPanel.jsx           Trend, momentum, confidence, support/resistance, news risk
    │   ├── ChartRead.jsx             The compact line chart + "open candlestick view" button
    │   ├── CandlestickChart.jsx      Full OHLC candlestick chart with EMA/pattern overlays
    │   ├── ConfluencePanel.jsx       The scored checklist of signals
    │   ├── DiagnosisReport.jsx       Bias, star rating, action, risk, "log this setup" button
    │   ├── PrescriptionPanel.jsx     Entry/stop/target + interactive position-size calculator
    │   ├── JournalPanel.jsx          Logged setups + outcome tracking + auto-check button
    │   ├── BacktestPanel.jsx         Backtest controls and results display
    │   ├── Modal.jsx                 Generic reusable popup dialog wrapper
    │   └── Disclaimer.jsx            The footer legal/educational disclaimer
    │
    ├── data/                    ← Static and reference data, and the external API client
    │   ├── pairs.js                  Demo-mode pair data + pair metadata (id/name/Twelve Data symbol)
    │   ├── twelveDataClient.js       fetch() wrapper for the Twelve Data REST API
    │   └── macroEvents.js            Hand-verified 2026 central bank + NFP event calendar
    │
    ├── analysis/                ← The "brain" — all market analysis logic, pure functions
    │   ├── indicators.js             EMA / RSI / MACD / ATR wrappers (via technicalindicators)
    │   ├── patterns.js               Swing high/low finder, Fibonacci calc, engulfing candle, RSI divergence
    │   ├── swingPoints.js            Fractal-style pivot (swing point) detection
    │   ├── chartPatterns.js          Double top/bottom, head & shoulders, triangle detection
    │   ├── newsRisk.js               Turns the macro calendar into a Low/Medium/High risk level
    │   ├── buildLivePair.js          Combines all of the above into one "pair" object (live mode)
    │   ├── backtest.js               Replays the engine bar-by-bar over history
    │   └── checkOutcome.js           Checks whether a pending journal entry's target/stop was hit
    │
    ├── engine/
    │   └── diagnosticEngine.js       Turns confluences into bias/confidence/stars/action/risk
    │
    └── hooks/                   ← Custom React hooks (reusable stateful logic)
        ├── useLiveMarketData.js      Manages live/demo mode, fetching, and 60-second caching
        └── useJournal.js             Manages journal entries via localStorage
```

## Why it's organized this way

- **`components/` vs `analysis/` is a hard boundary.** Nothing in
  `analysis/` imports React or touches the DOM — it's pure calculation.
  Nothing in `components/` contains market-analysis math directly — it calls
  into `analysis/` and displays the result. This means the analysis logic
  can be tested with plain Node.js scripts with no browser involved (which is
  exactly how it was verified during development).
- **`data/` is the only place that knows about the outside world** — the
  Twelve Data API and the hardcoded event calendar both live here, so if the
  data source ever changes, this is the only folder that needs to change.
- **One shared "pair" shape.** `buildLivePair.js` (for live data) and the
  post-processing at the bottom of `pairs.js` (for demo data) both produce
  objects with the exact same fields, which is what lets every component in
  `components/` stay data-source-agnostic.
