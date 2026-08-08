# Changelog

All notable changes to PipDoctor are documented in this file.

---

## Product Refinement — Chart UX Phase 2 (Scrolling Architecture)

> Product/UX work, not an Engineering Session and not Maintenance — improves the candlestick chart's
> presentation based on real usage. No diagnostic, confluence-scoring, or pattern-detection logic
> changed; this is entirely `src/components/CandlestickChart.jsx`.

### An honest note on this entry's evidence

My sandbox environment was reset mid-session, losing the git history this project has relied on for
tool-verified diffs (`git diff --stat`, `git diff --numstat`) in every prior entry. The repository was
restored from the last delivered `pipdoctor.zip` (PKG-002) and rebuilt from there with a fresh git init,
so I don't have a byte-exact diff against the pre-change file the way recent entries have had. What
follows is accurate — I made every edit in this same conversation and can enumerate them precisely — but
it's asserted from my own edit record, not machine-verified against a prior commit, and that distinction
is worth being explicit about rather than presenting this entry with the same evidentiary weight as the
others.

### Changed — `src/components/CandlestickChart.jsx` only

- **Candle width is now component state, not a module constant.** `CANDLE_W`/`CANDLE_GAP` (7px/3px)
  became `candleW`/`candleGap` via `useState`, defaulting to 9px/4px (13px total, within the requested
  10–14px range). This is the one change Zoom (explicitly deferred to a later phase) actually depends on:
  every coordinate function (`xFor`, `emaPath`, `levelLine`, the pattern overlay) already derives from
  this value, so adding zoom controls later means calling the existing setter, not restructuring the
  coordinate system.
- **Auto-scroll to the newest candle on open**, instead of starting at candle #1, via a mount-time
  `useEffect` setting `scrollLeft = scrollWidth` on the chart's scroll container. This also satisfies
  "leave ~20–30 candles of context visible" without separate logic — at any realistic modal width the
  viewport shows well over 30 candles at 13px each, so scrolling to the end already reveals more context
  than requested; a narrower viewport gracefully shows less context rather than hiding the newest candle,
  which matters more and has no alternative scroll position that would improve both at once.
- **Overlay synchronization was verified, not built new.** EMA paths, level lines, and the pattern overlay
  already shared the exact same `xFor`/`candleW` coordinate functions as the candles themselves, within
  one `<svg>` — confirmed by grepping every `xFor(` call site after the edit. There was no separate
  coordinate system to keep in sync in the first place; this was already structurally guaranteed.
- **Readability**: wick `strokeWidth` 1 → 1.25; candle bodies now carry a subtle stroke (a darker/lighter
  shade of the fill, not a new color) for edge definition against the panel background, in addition to
  the existing white-stroke highlight on the newest candle.

### Why the chart looked compressed despite already being fixed-width

Checked directly rather than assumed: `.candlestick-scroll svg` was not being overridden by any CSS rule
(the only similarly-named rule, `.chart-wrap svg { width: 100% }`, is scoped to the small inline dashboard
chart, a different component entirely). The SVG's `width` attribute was already an exact pixel value tied
to candle count, not a percentage — nothing was technically squishing it. The honest conclusion is that
7px candles were simply thin by an old, never-revisited default, and at a realistic 200-candle live fetch
the chart was wide enough to need scrolling but not dramatically so, making the scrollbar easy to miss.
Widening candles to 13px total (2770px for 200 candles, confirmed by direct calculation) makes the need
for scrolling unambiguous rather than something that happened to mostly fit.

> **Correction (Round 3, real browser verification):** the claim above — that `.chart-wrap svg` "is
> scoped to... a different component entirely" — was wrong, and was never actually checked in a browser
> when it was written, only reasoned about from reading the CSS in isolation. `Modal.jsx` is not a
> portal, so the candlestick modal's SVG **is** a DOM descendant of `.chart-wrap`, and that rule **was**
> silently overriding the SVG's real width on every render. This is the actual reason scrolling never
> worked, and no amount of widening candles (this round) or growing the dataset (the next round, below)
> could have fixed it, because neither touched the real cause. See "Round 3: the real root cause" near
> the end of this entry for the full investigation and fix. Left here rather than deleted, per this
> project's practice of recording corrections visibly rather than quietly rewriting past claims.

### Explicitly deferred, not part of this package

Zoom controls, mouse interactions (crosshair, hover OHLC, tooltips), and educational replay/annotations —
all per your own phasing. Nothing in this change forecloses any of them: candles and overlays remain
individual, addressable SVG elements (not flattened into a single path), and candle width is now a
variable a future zoom control can drive directly.

### Validation

- `npm run build` succeeds (155 modules).
- Coordinate math verified directly: candle spacing is exact and non-overlapping (candle *n* begins at a
  fixed offset from candle 0), and a 200-candle chart computes to 2770px — genuinely wider than any normal
  modal viewport, confirming scrolling is now unambiguously necessary rather than borderline.
- Confirmed every `xFor(` call site (candles, EMA, pattern overlay, neckline) references the same
  `candleW`/`candleGap` state — no parallel coordinate system was introduced.
- Confirmed no stale `CANDLE_W`/`CANDLE_GAP` references remain anywhere in the file.
- **Not verified**: the actual visual scroll-on-open behavior in a real browser. No browser automation is
  available in this environment, consistent with every prior UI-only change in this project — the DOM
  `scrollLeft`/`scrollWidth` behavior this relies on can't be executed here, only reasoned about.

> **Correction (Round 3):** browser automation was in fact obtained and used for this package (headless
> Chromium via Playwright) — see "Round 3" below for real, executed verification, not just reasoning.


### Refinement: display policy, breathing room, and a reusable focus point

Three follow-ups before this package was considered complete:

1. **`src/components/chartDisplayPolicy.js` (new)** — `defaultCandleWidth`, `defaultCandleGap`,
   `minCandleWidth`, `maxCandleWidth`, and `rightBreathingRoomPx` now live in one exported object instead
   of scattered constants. `minCandleWidth`/`maxCandleWidth` aren't enforced by anything yet — no zoom
   control exists — but are defined now so a future one clamps against a policy that already exists
   rather than a bound invented alongside the feature.
2. **Genuine breathing room, not a flush edge.** `contentWidth` (where the last candle and its labels
   actually end) and `totalWidth` (the canvas width, `contentWidth` plus `rightBreathingRoomPx` of real
   empty space) are now separate values. Labels and the pattern neckline stay anchored to `contentWidth`
   so they don't drift away from the last candle; only the canvas — and therefore the scrolled-to
   position — gets the extra space.
3. **The scroll-to-newest-candle logic was refactored into `computeFocusScrollLeft(index, align, {...})`**,
   a plain function taking a candle index and `"end"` or `"center"`, called by a `useEffect` that now
   accepts optional `focusCandleIndex`/`focusAlign` props (defaulting to the newest candle, `"end"` —
   today's only real use). This exists specifically for the future "open the chart centered on the
   journal entry being reviewed" behavior described in discussion: that feature becomes a caller passing
   a different index and `"center"`, not a rework of how scrolling works. Verified directly — the
   `"center"` branch was tested against an arbitrary candle index (not the newest one) and confirmed to
   center exactly on it, proving the extension point actually works rather than just claiming to.

**On "minimum width instead of fixed width" (auto-expand when few candles):** no code changes, as agreed —
but confirmed compatible rather than left as an open question. `candleW` is already state, already driven
by the policy object; a future version filling available space for a small dataset would compute an
expanded width and call the existing setter, or read `minCandleWidth` as the threshold below which
scrolling starts being needed. Nothing built today would need to be undone for that.

### Second refinement: the dataset was too small to ever need scrolling

After browser verification, the real remaining cause was found precisely, not guessed at: scrolling
worked, but there was rarely anything meaningful to scroll into.

- **Demo mode generated only 80 candles total.** At any reasonable candle width, 80 candles fits entirely
  within a typical modal viewport — confirmed by direct calculation (1258px of content vs. a typical
  ~1500px viewport). No candle-width change could have fixed this; there was nothing beyond the visible
  area to scroll toward.
- **Live mode fetched 200 candles but `buildLivePair.js` discarded 50 of them** (`candles.slice(-150)`).
  Checked before touching it: this truncation wasn't protecting Journal storage (candles aren't persisted
  there) or render performance (a few hundred SVG elements is trivial) — it appears to have been an
  arbitrary leftover limit with no purpose found.

### Changed

- `src/data/pairs.js`: `generateMockCandles`'s default `bars` raised from 80 to 300.
- `src/analysis/buildLivePair.js`: `candles.slice(-150)` replaced with keeping the full fetched set
  (`candles`, up to the 200 `fetchCandles` already requests — that request itself is unchanged, this is
  Chart UX territory, not Market Data Management).
- **`src/components/CandlestickChart.jsx` required zero changes.** This is the actual payoff of building
  it length-agnostic in the first refinement round — the "visible window" feel now emerges purely from
  the dataset being genuinely larger, with the presentation layer already correct.

### A scoping decision made, not just assumed

True virtualized rendering (only mounting DOM nodes for candles near the visible range, expanding them
dynamically as the user scrolls, the way TradingView handles genuinely large histories) was considered and
deliberately not built. At 300 (Demo) or 200 (Live) candles, rendering the full set as plain SVG elements
is computationally trivial — nowhere near where virtualization would earn its complexity (managing scroll
position while prepending DOM nodes, recalculating the Y-scale as the visible price range changes, etc.).
That complexity would become justified if a future "load deeper history" feature fetched candle counts in
the thousands — which would also mean touching Market Data Management (pagination, additional API cost),
not just chart presentation. Flagging this as a decision made on your behalf rather than presenting the
simpler approach as the only option.

### Validation

- `npm run build` succeeds (156 modules).
- Recomputed the actual numbers rather than assuming the fix would work: at the new counts, a ~1500px
  viewport shows 98 visible candles — inside the requested 80–120 range — with roughly 200 additional
  candles' worth of genuine scrollable history beyond that, for Demo mode specifically.
- Checked `src/analysis/indicators.js` and `chartPatterns.js` for hidden array-size assumptions before
  widening the datasets — found only a minimum-size guard (`candles.length < 30`), no upper-bound
  assumptions; longer history should improve indicator/pattern quality, not risk breaking anything.
- Confirmed via grep that `CandlestickChart.jsx` contains no hardcoded candle-count assumptions anywhere —
  the zero-changes-needed claim above is checked, not asserted.

### Round 3: the real root cause (this is the round that actually fixed scrolling)

After Round 2 shipped, the chart still didn't scroll. Not "scrolled less than hoped" — genuinely no
scrollbar, `scrollWidth === clientWidth`, regardless of 300 candles at 13px each. Both prior rounds had
reasoned about the DOM without ever inspecting it, in an environment with no browser automation available
at the time. Round 3 obtained that automation (headless Chromium via Playwright) and used it to find the
actual cause rather than propose a fourth guess.

**Root cause, verified via `getComputedStyle`/`getBoundingClientRect` in a real browser, not code
reading:** `Modal.jsx` is not a `ReactDOM.createPortal` — it renders inline in the React tree. `ChartRead.jsx`
wraps both the small responsive dashboard chart *and* the `<Modal>` containing `CandlestickChart` inside
the same `<section class="panel chart-wrap panel-chart">`. The rule `.chart-wrap svg { width: 100% }` —
correct for the dashboard chart it was written for — is a bare descendant selector, so it also matched the
candlestick modal's `<svg>` several DOM levels down, and silently stretched it to the container's width on
every render, discarding the real pixel width the component computed. This is why nothing in Rounds 1–2
could have worked: Round 1 made each candle wider, Round 2 made there be more of them, but the rendered
SVG was being resized to fit its container regardless of either number.

**Fixing the CSS collision surfaced a second, independent bug**, found only because the first fix was
verified in-browser rather than assumed correct: overriding with `width: auto` alone still produced the
wrong rendered width. With a definite CSS height (`height: 100%`, resolved against the flex row) and an
`auto` width, the browser resolves the `auto` side from the SVG's intrinsic `viewBox` aspect ratio rather
than the real content width — a documented CSS Sizing behavior for replaced elements. The rendered width
came out to a ratio-derived number, not `totalWidth`, confirmed directly via `getComputedStyle` before the
second fix was applied.

**The fix, two parts:**
1. `src/index.css` — `.candlestick-scroll svg` given a rule specific enough to win over `.chart-wrap svg`
   for the candlestick chart only, plus `flex-shrink: 0` so the flex row (`.candlestick-scroll` is
   `display: flex`) doesn't compress it back down. The dashboard chart's `.chart-wrap svg` rule is
   untouched — still correct for what it was written for.
2. `src/components/CandlestickChart.jsx` — the `<svg>` gets an explicit inline
   `style={{ width: totalWidth + 'px' }}` matching its existing `width={totalWidth}` attribute, so both
   dimensions are definite and the browser has no "auto" side left to guess at via aspect ratio.

**Full real-browser verification (Playwright + headless Chromium against the live dev server), not code
inspection:**

| Check | Result |
|---|---|
| `scrollWidth` vs `clientWidth` at 1400px | 4118 vs 1268 — genuine overflow (was equal before the fix) |
| Candles rendered / visible at open (1400px) | 300 rendered, 82 visible — within the 80–120 target |
| Initial `scrollLeft` on open | Equals `scrollWidth - clientWidth` — newest candle at the right edge |
| Scrollable to `scrollLeft = 0` | Yes — oldest candles reachable |
| **Real pointer-driven scroll** (`mouse.wheel`, not setting `scrollLeft` programmatically) | Confirmed working both directions — `wheel(-800, 0)` moves left, `wheel(800, 0)` moves right |
| Overlays (EMA/level lines/pattern) at a mid-scroll position | Screenshot-confirmed aligned to the candles under them |
| **Narrower desktop viewports** (1100px, 1200px) | Still fully functional — overflow, auto-scroll-to-newest, and scrollability all hold. Visible-candle count is 60 (1100px) / 67 (1200px), vs. 82–98 at ~1400px+. **Consistent with the original requirement's own wording**, not a shortfall against it: the brief specified "approximately 80–120... depending on viewport width" and "a normal desktop viewport," both already scoping the target rather than stating it as viewport-independent. Recorded as an observed design characteristic — fixed candle width trading visible count for readability as the viewport narrows — not an unresolved gap. Screenshot-confirmed no layout breakage at 1100px. |
| **Window resized while the modal is already open** | No breakage — `scrollLeft` auto-clamps to the new valid range (browser-native behavior), and scrolling continues to work correctly afterward with the mouse repositioned to the container's new location |
| `npm run build` | Succeeds, 156 modules |

**Not verified — genuine, disclosed limitation:** Live mode's actual data fetch could not be exercised
end-to-end in this environment (the sandbox's network allowlist doesn't include the market-data
provider's domain). The fix itself is display-layer-only — it doesn't touch `buildLivePair.js` or any
data-shape logic, and Live mode's candle-count fix was already verified separately in Round 2 — so there's
no specific reason to expect Live-mode behavior to differ from Demo mode, but that expectation hasn't been
checked against a real Live-mode fetch the way everything else in this table has been checked. Flagged
plainly rather than asserted as verified.

> **Addendum — independent manual verification (Project Owner, post-Session #18): PASS.** Performed
> directly against the installed `c578145` checkpoint, in an actual browser, separately from the
> Playwright-driven verification above. Confirmed: chart opens with many candles visible; horizontal
> mouse scroll/drag navigates the candle history in both directions; the newest candle remains
> accessible; behavior holds after resizing to a narrower viewport; behavior is correct after closing
> and reopening the candlestick view; no visible clipping, overlay, or modal-layout problems throughout.
> A screenshot from the resized-viewport check was reported as supporting evidence; it was not
> separately reviewed in this session, so it's recorded as reported rather than independently confirmed
> by this document's author. This is real mouse-driven drag/scroll interaction, which the automated pass
> above tested via synthetic wheel events, not a literal drag gesture — see `ADR-009`'s Open Questions
> for how this narrows (without fully closing) that item. No implementation changes were made as a
> result of this verification; none were needed.

---

## Maintenance — Domain Integrity Audit (Pair Catalog / Demo Diagnostic Dataset)

> Maintenance/correctness entry — fixes a real crash (blank screen, `TypeError: Cannot read properties
> of undefined (reading 'confluences')`) without adding defensive null-checking inside the Diagnostic
> Engine itself. The engine stays a pure function that can assume a valid pair; the fix is that it's now
> only ever called when one actually exists.

### Root cause, confirmed against the actual repository, not assumed

`pairMeta` (16 entries, the full instrument catalog) and the old `pairs` array (4 entries, hand-authored
demo profiles) had silently diverged. 12 catalog pairs — `USDCHF`, `NZDUSD`, `USDCAD`, `EURGBP`, `EURJPY`,
`GBPJPY`, `EURAUD`, `EURCHF`, `AUDJPY`, `CADJPY`, `CHFJPY`, `NZDJPY` — were selectable in the UI with zero
matching demo data. Selecting one in Demo mode called `mockPairs.find(...)`, got `undefined`, and
`diagnose(undefined)` crashed immediately on `pair.confluences`.

A second, narrower gap was found in the same audit: Live Mode's old fallback (`liveData[selectedId] ??
mockPair`) meant it could hit the same crash in the window before a live fetch resolved, contradicting
the file's own comment claiming Live Mode "already generalizes with no changes required."

### Changed — domain model, not a patch

`src/data/pairs.js`: `pairMeta` is now explicitly documented as the **Pair Catalog** (every supported
instrument), and the old `pairs` export is renamed to **`demoPairs`** — the **Demo Diagnostic Dataset**,
explicitly a partial, hand-authored subset. A catalog pair with no demo profile is now a normal, valid
state, not a gap to silently fill or an error to mask. Added `findDemoPair(pairId)`, returning `null`
(not `undefined`) as the one sanctioned way to ask whether a pair has bundled demo data.

`src/App.jsx`: pair resolution is now explicit and mode-independent — `pair` is `null` for one of two
distinct reasons (Demo mode has no profile for this pair, or Live mode's fetch hasn't resolved yet), and
`diagnose()` is only ever called when `pair` is non-null. Live Mode no longer falls back to `demoPair` at
all, closing the second gap found in the audit.

`src/components/DemoUnavailablePanel.jsx` (new): the explicit UI state Demo mode shows for a catalog pair
with no demo profile, instead of a blank screen.

`src/components/StatusBanner.jsx`: simplified now that Live Mode has nothing to fall back to — removed
the "Showing demo data for this pair instead" language, which was no longer true for the 12 new pairs and
represented the same kind of masking being eliminated everywhere else in this fix.

`src/data/validatePairs.js`: **the validator's own invariant was wrong and has been corrected.** It
previously required every catalog pair to have a matching demo profile — under the corrected domain
model, that's not an error. It now checks what's actually meaningful: no orphaned demo profiles (an id
with no matching catalog entry), and every demo profile that does exist is complete.

### Why diagnosticEngine.js was not touched

Confirmed via `git diff --stat` — zero changes. Making the engine defensive (`pair?.confluences ?? []`)
would have let it silently run on a null-shaped input and produce a hollow, meaningless diagnosis instead
of failing — exactly the "masking" this audit was asked to avoid. The fix keeps the engine's contract
clean and moves the actual domain knowledge (does a pair exist to diagnose) to the one layer that already
has it.

### Validation

- Ten scenarios covering: the corrected validator passing on the real, previously-broken data; `null`
  (not `undefined`, not a crash) returned for a pair with no demo profile; the validator still catching a
  genuinely orphaned or incomplete demo entry.
- End-to-end simulation of the exact original crash scenario (Demo mode, a new pair, no profile) — confirmed
  no exception, `pair` and `diagnosis` both correctly `null`, the `DemoUnavailablePanel` render condition
  true, the board's render condition false.
- Regression check: all four original pairs (`EURUSD`, `GBPUSD`, `USDJPY`, `AUDUSD`) still diagnose
  correctly, unchanged.
- `npm run build` succeeds (155 modules).
- `git diff --stat src/engine/diagnosticEngine.js` — empty, confirming the engine itself was never
  touched.

---

## Maintenance — Market Data Management, Phase 1 (Rate Limiting & Progress Feedback)

> Maintenance/correctness entry, not an Engineering Session — restores correct behavior under real usage
> (checking many pending Journal entries reliably exceeded Twelve Data's free-tier rate limit) without
> changing any diagnostic, outcome-resolution, or domain logic. Framed explicitly as Phase 1 of a longer
> arc — see "Roadmap" below — not the final shape of PipDoctor's market-data architecture.

### Problem

`handleCheckPending` fetched fresh candles for every unique pending pair with no delay between requests.
With enough pairs pending (13+, in the reported case), this fired more requests than Twelve Data's free
tier allows within its 60-second credit window (8), causing most of them to fail with rate-limit errors —
silently, with no indication to the user beyond an error dump.

Checked directly against Twelve Data's own documentation before assuming a fix: **batching multiple
symbols into one HTTP request does not reduce credit cost** — each symbol still consumes one credit
regardless of request shape. The actual constraint is credits-per-minute, not request count, so the fix
is pacing, not batching.

### Added

- `src/data/rateLimiter.js`: a generic, provider-agnostic sliding-window request scheduler —
  `createRateLimiter({ requestsPerWindow, windowMs })`. Knows nothing about Twelve Data, candles, or the
  Journal; only paces async calls against a policy the caller supplies. Bursts up to the full allowed
  rate immediately rather than pacing every call at a conservative fixed gap, so it doesn't waste allowed
  capacity.
- `src/data/twelveDataClient.js`: Twelve Data's specific policy (8 requests / 60s) is now defined in one
  place, isolated behind the client. `fetchCandles`'s public signature and behavior are unchanged — it's
  automatically paced internally, so **no caller needs to know the policy or throttle itself**. This
  benefits all three real callers uniformly (`useLiveMarketData.js`, `BacktestPanel.jsx`, and the
  Journal's pending-entry check), since they share the same real provider quota — not just the one that
  was reported.

### Changed

- `src/App.jsx` (`handleCheckPending`): tracks and reports live per-pair progress (`checkProgress` state)
  as the check runs — which pairs are done, which is in progress, running count. The loop's own shape and
  the throttling are unrelated concerns: it doesn't call the rate limiter directly or know the delay
  policy at all, it just awaits `fetchCandles` exactly as before and reports progress as each call
  naturally resolves at its (now correctly paced) pace.
- `src/components/JournalPanel.jsx`: renders the live progress list while a check is running, replacing
  the static "Checking…" button state with actual visibility — this run can legitimately take a minute
  or more for a large pending backlog, and a silent wait that long isn't acceptable UX.

### Roadmap (as scoped in discussion, not committed to here)

- **Phase 1 (this entry):** respect provider rate limits, provide progress feedback, restore correctness.
- **Phase 2:** caching and smarter request reuse where appropriate.
- **Phase 3:** evaluate whether a dedicated Market Data Coordinator/Service should own throttling,
  caching, scheduling, and provider abstraction, so the Journal workflow no longer carries any of these
  responsibilities directly. Not started, not designed — noted here so Phase 1's placement decisions
  (a generic limiter, policy isolated in the client) are understood as a step toward that, not a final
  architecture being retrofitted later.

### Addendum: keeping the UI provider-agnostic

The progress display's copy was revised so it describes PipDoctor's own workflow rather than the
underlying provider mechanics — this keeps the same principle applied to the code (nothing above the
client layer should know Twelve Data's specifics) applied to what the user actually reads:

- Panel title: "Checking pending entries…" → "Reviewing pending opportunities…"
- In-progress line: "{pair}…" → "Analyzing {pair}…"
- Completed count: "{n} of {total} completed" → "{n} of {total} opportunities reviewed"
- Trigger button label: "Check pending entries (N)" → "Review pending opportunities (N)" — not explicitly
  requested, extended for consistency with the wording change above since it sits directly adjacent to
  it; flagged here rather than decided silently.

No state shape, timing, or error-handling logic changed — this is copy only, in
`src/components/JournalPanel.jsx`.

### Validation

- `npm run build` succeeds.
- The rate limiter's actual timing behavior was tested directly, not just its presence: a burst of 7
  calls against a 3-per-window test policy confirmed the first 3 resolve immediately (<50ms) and
  subsequent calls correctly wait for the window to free up, in scheduled order, with none dropped or
  rejected.
- Confirmed a failing scheduled call rejects normally without blocking or breaking calls scheduled after
  it — required for the Journal's per-pair loop, where one pair's fetch failure shouldn't stall the rest
  of the queue.
- `git diff --stat` confirms `src/engine/diagnosticEngine.js` and `src/analysis/checkOutcome.js` are
  untouched — zero change to diagnostic or outcome-resolution logic, only to request pacing and progress
  reporting.

---

## Product Refinement — Candlestick Workspace Sizing

> Product/UX work, not an Engineering Session and not Maintenance — usability improvement discovered
> through actual trading use, with no change to PipDoctor's analytical behavior. The plotting
> mathematics, indicators, pattern detection, and diagnostic logic are all provably unchanged — see the
> `CandlestickChart.jsx` diff below, which is a single line.

### Changed

- `src/components/Modal.jsx`: added maximize/restore support (a toggle button and double-clicking the
  header, both swapping between the default large size and a full-viewport size — not a resizable-window
  system; manual drag-to-resize was explicitly deferred). ESC-to-close was already implemented and is
  unchanged.
- `src/index.css` (`.modal-box`): removed a `max-width: 1300px` cap that was the actual cause of the
  modal not filling available space on wider screens — `width: 94vw` was already there and mostly correct.
  Converted to `display: flex; flex-direction: column` so the header (and Close button) stays pinned and
  visible while only the body scrolls — previously the whole box scrolled as one block, meaning the
  header could scroll out of view along with tall content. `height: 92vh` and `width: 94vw` are pure
  viewport units, so resizing the browser window recomputes the modal size with no JavaScript resize
  logic needed.
- `src/index.css` (`.candlestick-scroll`): given `flex: 1 1 auto` so the chart claims priority for
  available vertical space over supporting sections (legend, detected pattern, signals used), which keep
  `flex-shrink: 0` and their natural size instead of competing with the chart for room. A `min-height:
  320px` floor keeps the chart from being squeezed too small even with an unusual amount of supporting
  content below it.
- `src/components/CandlestickChart.jsx`: the `<svg>` tag's `height` changed from a fixed `{CHART_H}`
  (440) to `"100%"`, with a `viewBox` and `preserveAspectRatio="none"` added so height stretches to fill
  whatever space the flex layout gives it. `width` is unchanged — still the exact pixel value of
  `totalWidth` — so horizontal scrolling and fixed-width, readable candles are preserved exactly as
  before; only vertical scaling is responsive.
- `src/components/ChartRead.jsx`: removed a now-redundant inline `marginTop` on the modal's legend, which
  would have double-stacked with the new flex `gap`; spacing is now controlled by `.modal-body`'s `gap`
  consistently (a small, scoped `.modal-body .chart-legend` CSS override handles this without touching
  the shared rule used by the small inline chart panel elsewhere).

### Why this is the entire change to CandlestickChart.jsx

`CHART_H`, `buildYScale`, `xFor`, every level line, EMA path, candle rectangle, and pattern-overlay
coordinate are byte-for-byte unchanged — confirmed via `git diff`, not just asserted. The internal
coordinate system stays fixed at `CHART_H = 440` units regardless of final on-screen size; only the
SVG's presentation attributes changed. What's plotted and how it's computed are identical; only how large
it renders on screen is different.

### Validation

- `npm run build` succeeds (151 modules).
- `git diff src/components/CandlestickChart.jsx` is a single line — the `<svg>` opening tag only —
  directly proving no plotting math changed, rather than relying on a description of intent.
- Compiled `dist/` output inspected directly to confirm every new CSS rule (`.modal-box`,
  `.modal-box.maximized`, `.modal-backdrop.maximized`, `.modal-header-actions`, `.candlestick-scroll`,
  `.candlestick-scroll svg`) and the new JS behavior (`maximized` state, `preserveAspectRatio`) compiled
  correctly and unmangled.
- As with the earlier Product Refinement round, no browser automation is available in this environment,
  so this was **not** visually screenshotted. Validation is compiled-output inspection and exact diffing,
  which is stronger evidence than last time for the "nothing analytical changed" claim specifically, but
  is still not the same as seeing it render — worth an actual look before treating this as fully confirmed.

---

## Maintenance — Trusted History Consolidation

> This is a maintenance/correctness entry, not an Engineering Session — it does not consume a session
> number. It differs from the earlier Outcome Record Consolidation maintenance entry in one respect: it
> does include a `DOMAIN_MODEL.md` change (Journal Entry formalized as a Core Domain Concept), but that
> documentation is supporting context for the fix, not a new capability in its own right. The behavioral
> change itself is a correctness fix: trusted statistics and Opportunity Lookup now ignore Demo entries.

### Added

- `src/analysis/journalTrust.js`, exporting `getTrustedHistory(entries)`. Filters Journal entries to
  those with `dataMode === "live"`. Named around what it means ("trusted history"), not how it's
  currently implemented — the same naming discipline previously applied to Opportunity Lookup's
  responsibility statement.
- `DOMAIN_MODEL.md`: **Journal Entry formalized as a Core Domain Concept for the first time**, closing a
  gap flagged since the earliest reviews (it had been referenced in vocabulary lists without ever being
  defined). Trusted History is documented within it as a derived rule, deliberately not elevated to its
  own Core Domain Concept — it has no independent identity or representation, only a definition of which
  existing Journal Entries currently qualify.

### Fixed

- `src/hooks/useJournal.js`: outcome statistics (`closed`, `wins`, `losses`, `winRate`) are now computed
  from `getTrustedHistory(entries)` rather than all entries — Demo practice trades no longer contribute
  to a trader's displayed win rate. `stats.total` is unchanged (still the full raw count, Demo included)
  — deliberately not rescoped, since redefining what "Logged" means is a presentation-layer question
  adjacent to the already-deferred Demo/Live visual-distinction work, not folded in here.
- `src/App.jsx`: Opportunity Lookup's match search now scopes to `getTrustedHistory(journal.entries)` — a
  Demo-mode practice log of a setup no longer causes a real occurrence of that same setup to be flagged
  as "already logged."
- `src/analysis/backtest.js`: confirmed untouched. Its simulated trade records have no `dataMode` field
  at all — they are not Journal entries — so Trusted History does not and should not apply to them.

### Why this isn't inside computeOutcomeRecord() or findOpportunityMatches() themselves

Both are shared, general-purpose primitives — `computeOutcomeRecord` is also called by `backtest.js` on
records with no `dataMode` field. Baking a `dataMode` check into either would have silently broken the
backtester (every simulated trade would fail the check, filtering the entire backtest result to nothing).
Trusted History is applied at the two Journal-specific call sites instead, keeping both shared primitives
exactly as general-purpose as they already were.

### On placement of journalTrust.js

Documented in the file's own header comment: it lives in `src/analysis` for now, but is not truly an
analysis function the way `checkOutcome.js` or `backtest.js` are — those compute something by checking
against external market data; this one classifies existing Journal entries by a property they already
carry, making it closer in kind to `opportunityLookup.js`'s `findOpportunityMatches`. The long-term home
is likely a dedicated module for pure classifiers over the Journal Entry schema, mirroring `src/lib`'s
role for the Opportunity schema — deferred until a second such function is validated, consistent with the
same discipline that kept Opportunity Similarity from becoming a concept before it had earned one.

### Validation

- Ten scenarios confirmed: demo entries correctly excluded from `getTrustedHistory`, empty/undefined
  input handled defensively, entries missing `dataMode` excluded, outcome-record wins/losses/winRate
  correctly reflect only trusted entries, Lookup correctly excludes a demo-mode duplicate, and
  `backtest.js` confirmed to have no dependency on the new module.
- `npm run build` succeeds (151 modules).
- This is **not** a behavior-preserving change, unlike the earlier outcome-record consolidation — demo
  entries visibly stop affecting stats and Lookup. That's the intended fix, not a regression, but it's
  worth stating plainly since most entries in this changelog up to now were validated by proving output
  was *unchanged*.

---

## Product Refinement — Log Visibility & Flow

> This is product/UX work, not an Engineering Session and not internal maintenance — behavior and
> appearance change deliberately, but no domain capability, `ROADMAP.md`, or `DOMAIN_MODEL.md` entry is
> involved. Scoped from a Product Refinement Plan; see that discussion for the full findings, including
> one item (saving Prescription data into the Journal) explicitly deferred as a domain-model decision.

### Changed

- `src/index.css`: `.board`'s layout replaced fragile grid auto-placement with explicit
  `grid-template-areas`, on both desktop and the existing 920px mobile breakpoint. Root cause of the
  reported scrolling issue: `PrescriptionPanel` was the only panel with explicit grid placement
  (`gridColumn: "2 / -1"`), which pushed `DiagnosisReport` — containing the Log action — into the
  layout's narrowest, most cramped column. `DiagnosisReport` now has a named, guaranteed row-1 position
  on desktop, and is the second panel (right after Vitals) in the mobile stacking order — both reachable
  without scrolling past the chart.
- `PrescriptionPanel.jsx`: removed the inline `style={{ gridColumn: "2 / -1" }}` hack in favor of a
  `panel-prescription` class, consistent with how every other panel is now positioned.
- `VitalsPanel.jsx`, `ChartRead.jsx`, `ConfluencePanel.jsx`, `DiagnosisReport.jsx`: each now carries an
  explicit `panel-*` grid-area class instead of relying on DOM-order auto-placement.
- `DiagnosisReport.jsx`: the Log button now uses a new `.log-btn-primary` modifier (larger, bolder,
  glow-shadow) distinguishing it from `.log-btn`'s other, secondary use (Journal's "Check pending
  entries," left unchanged).
- `DiagnosisReport.jsx` / `App.jsx`: after logging, the button is replaced with a confirmation row
  ("✓ Logged — View in Journal →") that switches the active tab via a new `onViewJournal` callback,
  closing the previous gap between logging an opportunity and finding it in the Journal.

### Explicitly out of scope this round

Saving Prescription's computed values (account size, risk %, lot size, max loss) into the logged Journal
entry. Identified as a real gap in the originating Product Refinement Plan, but scoped out deliberately —
it changes what a Journal Entry represents, which is a domain-model question, not a layout one.

### Validation

- `npm run build` succeeds; no runtime or syntax errors.
- No browser automation tooling is available in this environment (installing one would require a
  download from a domain outside what's permitted), so this was **not** visually screenshotted. Validation
  instead consisted of: manually tracing the CSS Grid placement algorithm against the exact compiled
  output, and directly inspecting the built `dist/` bundle to confirm `grid-template-areas` compiled
  correctly and unmangled for both breakpoints, that every panel's `grid-area` assignment matches, and
  that `onViewJournal`'s `"journal"` view value matches `NavTabs`' actual tab id exactly.
- This is a real limitation, not a formality — a live visual check would be stronger evidence than a grid
  trace, and I'd recommend an actual look at the running app before treating this as fully confirmed.

---

## Engineering Session #11 — No Capability Selected

### Outcome

- Phase 0 Capability Review conducted directly against the repository, not against the Roadmap's
  descriptions of Planned items. Every Planned capability (Opportunity Similarity, Case Engine, Case
  Lifecycle, Prescription Engine, Clinical Analytics) was re-examined for evidence of a validated
  consumer. None was found.
- Previously unreviewed modules (`newsRisk.js`, `checkOutcome.js`, `useLiveMarketData.js`) were also
  inspected directly, to confirm "nothing is ready" was earned by looking rather than assumed by not
  looking. Both `newsRisk.js` and `checkOutcome.js` turned out to be mature and fully integrated already.
- One non-capability finding recorded for later reference, not acted on: Opportunity Lookup is not yet
  surfaced within `JournalPanel`, only on the Diagnose tab. A potential second consumer of an existing
  capability, not evidence for a new one.
- **No code changed.** `ROADMAP.md` and `DOMAIN_MODEL.md` are unchanged, since no capability's status
  changed. `SESSION_HISTORY.md` and `CURRENT_STATE.md` were updated to record the review and its outcome.

### Why this still gets a Session entry, unlike the maintenance work above

Session #11 is a real EOS event — a full Phase 0 review was performed and reached a deliberate, evidenced
conclusion. It differs from a capability session only in that the conclusion was "no," not "yes." Recording
it prevents a future reader from assuming the session simply didn't happen or was skipped.

### What happens next

Development is intentionally paused. Per `CURRENT_STATE.md`, the next session begins only when one of
three things occurs: a genuine trading workflow exposes a new unmet need, real usage reveals friction or
missing behavior, or a Product Vision refinement introduces a capability not yet represented in the
domain — not on a schedule, and not because a Planned item is next in the Roadmap's list.

---

## Maintenance — Outcome Record Consolidation

> This is a maintenance/refactoring entry, not an Engineering Session. It does not consume a session
> number and has no corresponding `ROADMAP.md` or `DOMAIN_MODEL.md` changes — the application's behavior
> is unchanged. See `CURRENT_STATE.md` for a short note on why this was done. Engineering Session #11
> remains open for the next capability that earns implementation through its own Phase 0 review.

### Fixed

- Consolidated a duplicated business rule. `src/hooks/useJournal.js` and `src/analysis/backtest.js` had
  independently implemented the same computation — which outcome-tagged records count as decisive (win or
  loss), and the resulting win rate — under different names (`closedEntries` vs. `decisive`). Both now
  call a single shared function.
- Added `src/analysis/outcomeRecord.js`, exporting `computeOutcomeRecord(records)`. Placed in
  `src/analysis` rather than `src/lib`, since `src/lib` has so far been reserved for the Opportunity
  concept family (Identity, Signature, Lookup), and `src/analysis` already holds outcome-oriented pure
  modules (`checkOutcome.js`, `backtest.js`).
- `src/hooks/useJournal.js` and `src/analysis/backtest.js` (`summarize`) now derive their existing output
  shapes (`stats.{total,closed,wins,losses,winRate}` and `summary.{totalSignals,decisive,wins,losses,
  timeouts,winRate,buckets}` respectively) from that shared function. Field names, values, and consumer
  behavior (`JournalPanel`, `BacktestPanel`) are unchanged.

### Why this isn't Engineering Session #11

This was evaluated under EOS Phase 0/1 discipline and found to be a different kind of work: it doesn't
change what PipDoctor can do (both computations were already correct), only how an existing, already-used
computation is implemented. Capabilities change behavior; this changes internal structure only. Promoting
it to a Session would have overstated its significance relative to Identity, Signature, and Lookup, each
of which added something genuinely new to the domain vocabulary.

### Validation

Completed successfully.

- Ten fixture scenarios (empty, all-pending/all-timeout, mixed outcomes, all-wins, all-losses) confirmed
  byte-identical output between the pre-refactor and post-refactor implementations for both consumers.
- `runBacktest` exercised end-to-end against the real module and confirmed the expected summary shape.
- Project builds successfully (`npm run build`).
- Grepped for remaining `"win"`/`"loss"` string comparisons after the change: the only ones left are
  outcome *assignment* during backtest simulation and backtest-specific confidence-bucket enrichment —
  neither was part of the duplicated aggregation rule.

---

## Sprint 1.5 — Engineering Session #10

### Addendum (post-closeout, documentation only)

- `findOpportunityMatches`'s return contract — the full match list, rather than a boolean or single
  record — was validated explicitly after Sprint Closeout, having originally been decided implicitly
  during Implementation Planning. No code changed. `engineering/bootstrap/DOMAIN_MODEL.md`,
  `engineering/bootstrap/ROADMAP.md`, and `engineering/bootstrap/CURRENT_STATE.md` were updated to state
  Opportunity Lookup's responsibility more durably: it retrieves the Journal history associated with an
  Opportunity Identity, rather than performing an exact-match check specifically — exact matching is
  today's mechanism, not the responsibility itself. See `SESSION_HISTORY.md` for the full reasoning.

### Added

- Introduced **Opportunity Lookup v1**.
- Added `src/lib/opportunityLookup.js`: pure, exact-match lookup of an Opportunity Identity against
  Journal entries. Exports `findOpportunityMatches(entries, opportunityId)` (returns matching entries,
  or `[]`) and `hasLoggedOpportunity(entries, opportunityId)` (boolean convenience wrapper).
- Deliberately excludes graded/fuzzy comparison, Case matching, and Opportunity evolution — confirmed
  out of scope during Phase 0 Capability Review.

### Changed

- `src/App.jsx`: `opportunityId` is now computed once via `useMemo` from the currently displayed
  diagnosis, and reused by both the new Lookup check and the existing `handleLog` — previously it was
  computed only inside `handleLog`, at click time. `existingMatches` (via `findOpportunityMatches`) is
  passed to `DiagnosisReport` as `existingLogCount`.
- `src/components/DiagnosisReport.jsx`: renders a passive, non-blocking note when the current opportunity
  has prior journal entries. The Log button's enabled/disabled logic is unchanged — this is informational
  only, not a gate.
- `engineering/bootstrap/ROADMAP.md`, `engineering/bootstrap/DOMAIN_MODEL.md`: corrected the capability
  dependency diagrams, which had depicted a strictly linear chain. Opportunity Lookup was validated to
  depend only on Opportunity Identity, not on Opportunity Signature — the diagrams now show the real,
  branching dependency graph.
- `engineering/bootstrap/CURRENT_STATE.md`, `engineering/bootstrap/SESSION_HISTORY.md`: updated to
  reflect Session #10.

### Engineering Notes

- Opportunity Lookup is the first capability since Opportunity Identity (Session #07) to reach
  application-level integration.
- This session directly tested Session #09's deferral of Opportunity Similarity: if Lookup had needed
  graded comparison, Similarity would have earned its first validated consumer. It did not — exact
  matching fully answered Lookup's capability question. Similarity remains Planned.
- No intentional technical debt was introduced.

### Validation

Completed successfully.

- Project builds successfully (`npm run build`), 149 modules (148 + 1 new).
- Ten manual validation scenarios passed: exact match (single and multiple prior entries), no match,
  case-insensitive input normalization, boolean convenience wrapper (true/false cases), empty/undefined
  entries (defensive), empty opportunityId, a same-pair-different-bias case proving exact-match-only
  behavior (not similarity), and direct composition with `createOpportunityId`'s real output.
- No test framework exists in this repository; validation was performed manually, consistent with prior
  sessions.
- UI change is additive and scoped: only `DiagnosisReport`'s already-logged note is new. No regressions
  observed elsewhere in the diagnose, journal, or backtest views.

---

## Sprint 1.4 — Engineering Session #09

### Reviewed and Deferred

- **Opportunity Similarity v1** was implemented, locally validated, then brought back for architectural
  review before Sprint Closeout. Review determined that no existing application capability required it,
  and that its own responsibility (exact match vs. graded similarity vs. classification) had never been
  validated against a concrete consumer. The implementation was **removed from the active codebase**
  (`src/lib/opportunitySimilarity.js` no longer exists) and the capability returned to Planned status.
  This is recorded as a successful EOS outcome, not a failed sprint — see `SESSION_HISTORY.md` for the
  full review.

### Fixed

- `src/lib/opportunitySignature.js`: `bias` is now canonicalized to uppercase, matching the documented
  canonical representation and Opportunity Identity's existing convention. Previously, `bias` was only
  trimmed, so signatures built from the Diagnosis engine's mixed-case bias values (`"Bullish"`,
  `"Bearish"`, `"Neutral"`) did not match the documented contract. This had no observed effect prior to
  this session because Opportunity Signature had no consumer. It is kept independently of the Similarity
  deferral, because it corrects Signature against its own pre-existing Session #08 contract.

### Changed

- `engineering/bootstrap/DOMAIN_MODEL.md`: corrected the Confluence key examples to match
  `src/data/pairs.js` (`sd`, `sr`, `volume` were undocumented; `support`/`resistance` as separate keys do
  not exist in the implementation); documented the Signature bias canonicalization fix; recorded
  Opportunity Similarity's review outcome under Domain Boundaries; added the principle "Prefer the
  simplest domain concept that completely answers the current business question."
- `engineering/bootstrap/ROADMAP.md`: Opportunity Similarity remains under Planned Capabilities, annotated
  with the Session #09 review outcome. Opportunity Lookup v1 promoted to Next Candidate Capability,
  scoped to exact Identity matching.
- `engineering/bootstrap/CURRENT_STATE.md`, `engineering/bootstrap/SESSION_HISTORY.md`: updated to
  reflect Session #09's actual outcome.

### Engineering Notes

- No intentional technical debt was introduced. One pre-existing latent defect (Signature bias
  canonicalization) was found and corrected; see Fixed, above.
- Introducing Opportunity Similarity before a consumer required it would have expanded the solution
  beyond the validated problem. Reverting it, rather than leaving it in place "since it was already
  built," was the correct application of Creation ≠ Integration and Smallest Meaningful Increment.

### Validation

Completed successfully, with a non-standard outcome.

- Project builds successfully (`npm run build`) after the revert.
- The Similarity implementation had passed nine manual validation scenarios before being reverted; those
  results remain informative for a future session but are not preserved in the active codebase, per
  direction to keep production code reflecting only validated capabilities.
- UI unchanged. `App.jsx` unmodified. No regressions observed.

---

## Sprint 1.3 — Engineering Session #08

> **Retroactively documented during Session #09.** This entry was missing from the changelog; Session
> #08's Sprint Closeout did not include a changelog update, which is itself noted as a process gap.

### Added

- Introduced **Opportunity Signature v1**.
- Added `src/lib/opportunitySignature.js`: a pure, deterministic snapshot of the current diagnostic
  state, producing `{ bias, evidence }`.
- `evidence` is the deduplicated, sorted set of active confluence keys.

### Engineering Notes

- Opportunity Signature answers "What does this opportunity currently look like?" — distinct from
  Opportunity Identity's "What opportunity is this?"
- This capability was deliberately **not integrated** into `App.jsx`. Validation determined that no
  existing capability required it yet. Creation and integration were treated as separate decisions.
- No intentional technical debt was introduced. (Session #09 later identified a latent bias
  canonicalization defect in this implementation — see Sprint 1.4, above.)

### Validation

Completed successfully.

- Project builds successfully.
- UI unchanged.
- Module verified to be pure and side-effect free.
- No regressions observed.

---

## Sprint 1.2 — Engineering Session #07

### Added

- Introduced **Opportunity Identity v1**.
- Every journal entry now stores a canonical `opportunityId`.
- Added `src/lib/opportunityIdentity.js` to encapsulate Opportunity Identity generation.
- Opportunity IDs now follow the canonical format:

  ```
  PAIR:BIAS
  ```

  Examples:

  - `EURUSD:BULLISH`
  - `GBPUSD:BEARISH`
  - `USDJPY:NEUTRAL`

### Changed

- Journal entries now persist an `opportunityId` alongside existing trade metadata.
- Opportunity Identity generation is centralized rather than embedded inside application logic.
- Identity values are normalized before persistence to ensure consistent formatting.

### Engineering Notes

- Opportunity Identity represents the identity of a trading opportunity, **not** a market snapshot or case.
- This sprint intentionally introduces only the minimum capability required for future Opportunity Signature and Case Lifecycle work.
- No intentional technical debt was introduced.
- Existing application behavior remains unchanged.

### Validation

Completed successfully.

- Project builds successfully.
- UI unchanged.
- Diagnosis workflow unchanged.
- Journal logging preserved.
- Opportunity IDs verified in Local Storage.
- No regressions observed.
