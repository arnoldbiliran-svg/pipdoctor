# 09 — Source Code Walkthrough

## Purpose of this document
Explains how the major modules actually work — in plain English first, then
with technical detail — so another developer (or a future you) can modify
this code confidently without having to reverse-engineer it from scratch.

---

## 1. `buildLivePair.js` — the central assembly function

**Plain-English purpose:** Takes a raw list of hourly price candles for one
currency pair and turns it into everything the rest of the app needs to
display: the trend, the momentum, where support/resistance sit, whether any
chart pattern has formed, what the suggested trade would be, and a scored
list of which technical signals currently agree with each other.

**Inputs:** `id` (e.g. `"EURUSD"`), `name` (e.g. `"EUR/USD"`), and `candles`
(an array of `{time, open, high, low, close, volume}` objects, oldest-first).

**Outputs:** A single "pair" object — the same shape used everywhere else in
the app (see [03-Folder-Structure.md](./03-Folder-Structure.md)).

**Dependencies:** `indicators.js`, `patterns.js`, `newsRisk.js`,
`chartPatterns.js`.

**Business logic, step by step:**
1. Calculate EMA20 and EMA50 → compare their order and the current price to
   decide **Trend** (Bullish/Bearish/Neutral).
2. Calculate RSI(14) → how far it sits from 50 decides **Momentum**
   (Weak/Moderate/Strong).
3. Find the most recent swing high/low → derive **support**, **resistance**,
   and the **61.8% Fibonacci level**.
4. Check each of 8 "confluence" conditions (trend alignment, Fibonacci
   proximity, a reversal candle at a swing zone, support/resistance
   proximity, EMA50 proximity, RSI divergence, a MACD cross, and — new — a
   confirmed, trend-aligned chart pattern) and mark each `active: true/false`.
5. Compute a suggested **entry/stop/target** using ATR (volatility) for the
   stop distance and a fixed 2.5:1 reward ratio for the target.
6. Look up **news risk** from the hardcoded macro calendar.
7. Return everything as one object.

**Sample (simplified) usage:**
```js
import { buildLivePair } from "./analysis/buildLivePair.js";

const pair = buildLivePair("EURUSD", "EUR/USD", candles);
// pair.trend, pair.confidence-related fields, pair.confluences, pair.entry, etc.
```

**Common modifications:**
- Changing a confluence's point value: edit the `points` field directly in
  the `confluences` array inside this function.
- Adding a new confluence: add one more object to the `confluences` array,
  following the existing `{key, label, points, active}` shape — no other
  file needs to change, since `ConfluencePanel.jsx` renders whatever's in
  that array automatically.
- Changing trade-plan sizing: edit the `stopDistance`/`target` calculation
  near the bottom of the function.

---

## 2. `diagnosticEngine.js` — turning confluences into a verdict

**Plain-English purpose:** Takes the list of active/inactive confluences a
pair already has and decides: how confident are we (0–100%), which
direction (Bullish/Bearish/Neutral), how many stars (1–5), what should the
trader actually do, and how risky is this right now.

**Inputs:** A `pair` object (from `buildLivePair` or the demo dataset).

**Outputs:** `{confidence, bias, stars, action, riskLevel, explanation, active}`

**Business logic:**
```js
confidence = sum of points of all active confluences, capped at 100
bias = "Neutral" if confidence < 40, else the pair's trend
stars = confidence bucketed into 1–5
action = a sentence chosen from a small decision table based on bias + confidence
riskLevel = "High" if newsRisk is High or price is within 10 pips of a key level; "Medium" if newsRisk is Medium; else "Low"
explanation = an auto-generated sentence listing which signals are active, in plain English
```

**Common modifications:** The confidence-to-stars thresholds, the
confidence-floor for a non-Neutral bias (currently 40), and the wording of
`action` sentences are all simple, readable constants/conditionals near the
top of this file — safe to tune without touching anything else.

---

## 3. `chartPatterns.js` + `swingPoints.js` — real geometric pattern detection

**Plain-English purpose:** Looks at the actual shape of recent price
history — not a hardcoded flag — to spot classic chart patterns: Double
Top/Bottom, Head & Shoulders (and its inverse), and the three triangle
types.

**How it actually works:**
1. `findSwingPoints()` scans the candles and marks a candle as a "swing
   high" if its high is the highest within a small window of neighbors on
   both sides (and mirrors this for swing lows). This is a standard
   technique called fractal pivot detection.
2. `chartPatterns.js` then looks at the most recent 3 swing points (for
   Double Top/Bottom) or 5 (for Head & Shoulders) and checks specific
   geometric conditions — e.g. for a Double Top: are the two peaks within
   0.25% of each other in price?
3. Triangles are detected differently: the last few swing highs and lows
   are each checked for whether they're roughly flat, rising, or falling,
   and classified accordingly (flat top + rising bottom = Ascending
   Triangle, etc.)
4. Each detected pattern is marked **"forming"** (hasn't broken its
   neckline/trendline yet) or **"confirmed"** (price has closed through it).

**This was unit-tested with hand-crafted synthetic data before being wired
into the app** — a script built a "zigzag" price path through specified
turning points and verified each pattern type was correctly detected (and
that a plain uptrend correctly detected nothing). This is good practice to
repeat if this logic is ever modified — see the pattern in
[10-Repository-Guidelines.md](./10-Repository-Guidelines.md).

**A real bug that was found and fixed here, worth knowing about:** pattern
point *indices* are calculated against whatever candle array was fed into
the detector, but the candlestick chart only displays a shorter, truncated
slice of that array. Drawing the pattern by raw index would have
misaligned it on screen. The fix: match each pattern point by its `time`
value against the displayed candle array instead of trusting the raw index.
Any future code that both detects something against a longer array *and*
displays it against a shorter one should use this same time-matching
approach.

**Common modifications:** Similarity tolerances (e.g. `0.0025` for how close
two peaks need to be) are the main tuning knobs, passed to `isNear()`
directly in each detector function.

---

## 4. `newsRisk.js` + `macroEvents.js` — calendar-based, not API-based

**Plain-English purpose:** Flags whether a major, market-moving event (a
central bank rate decision or the US jobs report) is happening soon, without
calling any external news API.

**How it works:** `macroEvents.js` is a hardcoded list of 2026 Federal
Reserve, ECB, Bank of England, and Bank of Japan decision dates (verified
against each bank's own published schedule), plus a formula for NFP dates
(always the first Friday of the month — a rule, not a lookup).
`getNewsRisk(pairId, now)` checks how close `now` is to any event relevant
to either currency in the pair, returning **High** (within 3 hours),
**Medium** (within 24 hours), or **Low** (with the next upcoming event shown
for context).

**Common modifications:** Add next year's dates to `macroEvents.js` when
2026 events are exhausted. The High/Medium time windows are two constants
(`HIGH_WINDOW_MS`, `MEDIUM_WINDOW_MS`) at the top of `newsRisk.js`.

---

## 5. `backtest.js` — replaying the engine over history

**Plain-English purpose:** Answers "if I'd been using this exact scoring
system on real historical data, would it have actually worked?"

**How it works:** Walks forward through a historical candle array one bar
at a time. At each point, it calls `buildLivePair()` and `diagnose()` using
*only* the candles up to that point (no look-ahead — a genuinely fair
test), and if a signal fires above the chosen confidence threshold, it then
looks forward to see whether price hit the target or the stop first. Only
one simulated trade is open at a time. Results are summarized overall and
broken down by confidence bucket (50–64%, 65–79%, 80–100%) — the bucket
breakdown is the real test of whether the score means anything.

**Performance note:** Recomputing indicators from scratch at every single
bar is intentionally simple rather than optimized — fine for a few hundred
candles in a browser, but would need real optimization (incremental
indicator updates) if run over years of data.

**Common modifications:** `confidenceThreshold` and `maxHoldBars` are passed
in as options from `BacktestPanel.jsx`; the confidence bucket boundaries are
hardcoded in the `summarize()` helper at the bottom of the file.

---

## 6. `checkOutcome.js` — resolving a journal entry automatically

**Plain-English purpose:** Given a journal entry that's still "pending,"
and a fresh batch of candles, figures out whether price has hit the target
or the stop since the entry was logged — and if so, which one happened
first.

**How it works:** Filters the candle array down to only candles at or after
the entry's logged timestamp, sorts them chronologically, then walks
through checking each candle's high/low against the entry's stop and target
in order.

---

## 7. React hooks: `useLiveMarketData.js` and `useJournal.js`

**`useLiveMarketData`** owns the Live/Demo toggle, the fetched-data cache
(keyed by pair ID, each entry stamped with a fetch time so it can expire
after 60 seconds), and loading/error state. `App.jsx` calls its `fetchOne()`
function whenever the selected pair changes while Live mode is on.

**`useJournal`** loads the journal array from `localStorage` once on mount,
and exposes `addEntry`/`updateEntry`/`deleteEntry`, each of which
recalculates the full array and writes it straight back to `localStorage`.
It also computes simple derived stats (win rate, totals) on every render —
cheap enough at this data scale that no memoization was needed.

---

## Testing approach used during development

There is no formal automated test suite (no Jest, no Vitest configured in
`package.json`). Instead, each new piece of analysis logic was verified with
small, throwaway Node.js scripts before being wired into the UI — feeding in
hand-crafted or synthetic data and checking the output against hand-worked
expectations (e.g. the pattern-detection zigzag test described above, and a
similar approach for `resolveOutcome()` and `runBacktest()`). This is a
reasonable lightweight practice to continue: **any new pure function in
`src/analysis/` should get a quick synthetic-data check before being trusted
in the UI.** See [17-FAQ.md](./17-FAQ.md) for a note on formalizing this into
a real test suite later.
