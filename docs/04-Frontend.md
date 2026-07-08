# 04 — Frontend Documentation

## Purpose of this document
Explains how the user interface is built: its structure, how data flows
through it, and how each major piece works together.

---

## Framework

React 18, using function components and hooks exclusively (no class
components). Built and served by Vite. See
[02-Tech-Stack.md](./02-Tech-Stack.md) for details on both.

## "Pages" and routing

There is no traditional multi-page routing (no React Router, no URL changes).
The entire app is a **single page** with three tab-switched views, controlled
by one piece of state in `App.jsx`:

```js
const [view, setView] = useState("diagnose"); // "diagnose" | "journal" | "backtest"
```

`NavTabs.jsx` renders the three tab buttons and calls `setView` on click.
`App.jsx` conditionally renders `<DiagnosisReport>`/`<VitalsPanel>`/etc.,
`<JournalPanel>`, or `<BacktestPanel>` based on that value.

## Component tree

```mermaid
graph TD
    App --> Header
    App --> NavTabs
    App --> StatusBanner
    App -->|Diagnose tab| VitalsPanel
    App -->|Diagnose tab| ChartRead
    App -->|Diagnose tab| ConfluencePanel
    App -->|Diagnose tab| DiagnosisReport
    App -->|Diagnose tab| PrescriptionPanel
    App -->|Journal tab| JournalPanel
    App -->|Backtest tab| BacktestPanel
    App --> Disclaimer
    Header --> PulseMonitor
    ChartRead --> Modal
    Modal --> CandlestickChart
```

## State management

No external state library. State lives in three places:

1. **Local component state** (`useState`) for simple UI state — which tab is
   active, which pair is selected, form input values (account size, risk %).
2. **Custom hooks** for anything with side effects or persistence:
   - `useLiveMarketData` (in `App.jsx`) — owns whether Live/Demo mode is on,
     the fetched live data cache, loading/error state
   - `useJournal` (in `App.jsx`) — owns the array of journal entries, backed
     by `localStorage`
3. **Prop drilling** — `App.jsx` computes the current `pair` and `diagnosis`
   objects once, then passes them down as props to whichever child
   components need them. There is no context API or global store; the
   component tree is shallow enough that this stays simple.

## UI flow: how a diagnosis gets to the screen

```mermaid
sequenceDiagram
    participant User
    participant App
    participant Hook as useLiveMarketData
    participant API as Twelve Data
    participant Engine as buildLivePair + diagnose

    User->>App: selects a pair / toggles Live
    App->>Hook: fetchOne(pairMeta)
    Hook->>API: GET /time_series
    API-->>Hook: raw candle JSON
    Hook->>Engine: buildLivePair(id, name, candles)
    Engine-->>Hook: pair object (trend, confluences, entry/stop/target...)
    Hook-->>App: liveData[pairId] = pair
    App->>Engine: diagnose(pair)
    Engine-->>App: diagnosis (bias, confidence, stars, action, risk)
    App->>App: re-render VitalsPanel, ChartRead, ConfluencePanel, DiagnosisReport, PrescriptionPanel
```

## Forms and validation

Two simple numeric inputs exist, both in `PrescriptionPanel.jsx`: **Account
size (USD)** and **Risk per trade (%)**. There's no formal validation
library — invalid/empty input is coerced with `Number(value) || 0`, so a
blank or non-numeric entry falls back to zero rather than crashing.

## Charts

Two custom-built chart components, both hand-drawn with raw SVG (no charting
library like Chart.js or Recharts is used):

- **`ChartRead.jsx`** — a compact line chart of recent closing prices with
  horizontal reference lines (support, resistance, Fibonacci, entry, stop,
  target)
- **`CandlestickChart.jsx`** — a full, horizontally-scrollable OHLC
  candlestick chart, with EMA20/EMA50 overlaid, the same reference lines, and
  (when one is detected) the chart pattern drawn as connected points plus a
  neckline

Both read their price data from the same `pair` object described in
[03-Folder-Structure.md](./03-Folder-Structure.md).

## Responsive design

The main dashboard uses a CSS grid (`.board` in `index.css`) that switches
from a 3-column layout to a single column below 920px width via a media
query. The candlestick chart and its modal are less optimized for small
screens — the modal is sized as `96vw` wide, and the chart itself scrolls
horizontally rather than shrinking.

## Theme system

A single dark "clinical diagnostic" theme, defined entirely with CSS custom
properties at the top of `index.css` (e.g. `--bg`, `--pulse-green`,
`--risk-coral`, `--font-mono`). There is no light/dark toggle and no
theming system beyond this one fixed palette.

## Reusable components

- **`Modal.jsx`** — a generic popup wrapper (backdrop, close button,
  Escape-to-close) used currently only by the candlestick view, but written
  to accept any `children`
- **`PulseMonitor.jsx`** — a small animated SVG whose pulse speed and color
  depend on the `confidence`/`bias` props passed to it; used only in the
  header today but self-contained enough to reuse elsewhere

## Authentication

**None.** There are no user accounts, no login screen, and no concept of
"which user" data belongs to — the app assumes a single person using their
own browser. See [14-Security.md](./14-Security.md) for what this means in
practice.
