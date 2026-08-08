# ADR-009: Candlestick Chart Scrolling Architecture

**Status:** Accepted — new decision, Engineering Session #18. Closes PKG-003 (Chart UX Phase 2),
a three-round package: fixed-width candle architecture (Round 1), dataset sizing (Round 2), and
the real root cause of why scrolling never actually worked despite both (Round 3). See
`CHANGELOG.md`'s "Product Refinement — Chart UX Phase 2" entry for the full round-by-round
account, including two corrections left visible rather than silently rewritten.

**Verification status:** both performed, independently. (1) Automated browser verification,
Session #18 — headless Chromium via Playwright, against the running dev server. (2) Manual
browser verification, performed directly by the Project Owner against the installed `c578145`
checkpoint, after Session #18 — result: PASS, no remaining behavioral issues identified. See
`CHANGELOG.md`'s Round 3 addendum for the manual verification's full checklist.

## Context

The candlestick modal was meant to behave like TradingView: a fixed number of candles visible
at a readable width, genuine horizontal overflow into history beyond that, auto-scrolled to the
newest candle on open. Two rounds of work — making candle width configurable state, then
enlarging the underlying dataset — each addressed a real, verified problem (an old 7px default;
Demo mode generating only 80 candles) but did not fix the actual defect: the chart still didn't
scroll at all after either change, because neither one had been checked against a running
browser. `CHANGELOG.md`'s Round 1 entry explicitly states browser automation wasn't available at
the time and reasons about `scrollLeft`/`scrollWidth` instead of executing against them — a
disclosed limitation, not a hidden one, but a limitation that turned out to hide the real bug.

Round 3 obtained real browser automation and used it to find the actual cause: `Modal.jsx` is
not a portal, so the candlestick chart's `<svg>` is a genuine DOM descendant of
`.chart-wrap` (the section wrapping both it and an unrelated dashboard chart), and
`.chart-wrap svg { width: 100% }` — correct for the dashboard chart it was written for — was
silently overriding the candlestick chart's real computed width on every render. No candle-width
or dataset-size change could have fixed this, because neither touched the actual cause.

## Decision

Four things are the actual architecture PKG-003 arrived at, not just the bug fix:

1. **Candle width is component state, driven by a centralized display policy**
   (`src/components/chartDisplayPolicy.js`), not a module-level constant. Every coordinate
   function (`xFor`, EMA/level-line paths, the pattern overlay) derives from this one value, so
   a future zoom control changes one piece of state rather than restructuring the coordinate
   system.
2. **The chart's rendered width must be genuinely wider than its container, not scaled to fit
   it.** `totalWidth` (content width plus deliberate right-side breathing room) is applied as
   both the SVG's `width` attribute and an explicit inline CSS `width` — not left to a CSS rule
   to resolve, and not left as `width: auto`, which (see Rationale) does not reliably mean "use
   the attribute's pixel value" once a definite height is also present.
3. **A component whose sizing must not be touched by ancestor styling needs its own
   sufficiently-specific CSS rule, not merely the absence of a conflicting one.** `Round 1`'s
   own validation checked whether a conflicting rule existed by reading the stylesheet and
   concluded it didn't; it did, several hundred lines away, written for an unrelated component
   that happens to share a DOM ancestor because `Modal.jsx` isn't a portal. `.candlestick-scroll
   svg` now carries an explicit, component-scoped rule (plus `flex-shrink: 0`, since its parent
   is a flex row) specifically so it wins regardless of what else is added to `.chart-wrap` in
   the future.
4. **The initial scroll position is a reusable extension point, not a hardcoded "scroll to the
   end."** `computeFocusScrollLeft(index, align, {...})` accepts any candle index and `"end"` or
   `"center"`; today's only caller passes the newest candle and `"end"`, but a future "open this
   chart centered on the candle behind this Journal entry" feature is a new caller, not a rework
   of the scrolling mechanism.

## Responsibilities

**`CandlestickChart.jsx` owns:**
- Rendering a fixed number of candles at a fixed, readable width, with real DOM overflow the
  browser genuinely has to scroll to reveal.
- Computing and applying its own width — both the SVG attribute and the CSS that governs its
  rendered size — rather than trusting an ancestor's stylesheet to leave it alone.
- The initial focus/scroll position via the `computeFocusScrollLeft` extension point.

**`CandlestickChart.jsx` explicitly does NOT own:**
- Fetching or truncating candle data — that's `buildLivePair.js` (Live) and `pairs.js` (Demo),
  both already fixed in Round 2 to stop discarding history before this component ever sees it.
- Zoom controls — the architecture (`candleW` as state, `minCandleWidth`/`maxCandleWidth` already
  defined in `chartDisplayPolicy.js`) is ready for them; no UI for them exists, deliberately, per
  the original phasing.
- The dashboard's own small responsive line chart's sizing — `.chart-wrap svg { width: 100% }`
  remains correct and untouched for that component; this ADR's fix is scoped to
  `.candlestick-scroll svg` specifically, not a removal of the rule that caused the bug.

## Current / Future Consumers

**Current:** the "Open candlestick view" modal reachable from the Diagnose tab, in both Demo and
Live mode (Live mode's *data* path was fixed in Round 2; its actual fetch could not be exercised
end-to-end in this environment — see Consequences).

**Future:**
- Zoom controls — would call the existing `candleW` setter; no coordinate system rework needed.
- "Open centered on a specific historical candle" (e.g., from a Journal entry) — would pass
  `focusCandleIndex`/`focusAlign` props that already exist and are already tested against an
  arbitrary index, not just the default "newest candle" case.

## Rationale

**Why real overflow instead of a scaled/fit-to-container SVG:** the entire point of the
TradingView-like behavior requested is that the user can tell there's more history than what's
visible and can scroll to it. A `viewBox`-scaled SVG that always fits its container can never
provide that signal, no matter how the coordinate math inside it is tuned — this is a genuine
architectural requirement, not a styling preference, which is why Round 1 and Round 2's changes
(candle width, dataset size) could look individually reasonable while never actually being able
to fix the symptom.

**Why `width: auto` plus a definite height isn't sufficient, verified rather than assumed:**
per CSS Sizing behavior for replaced elements with an intrinsic aspect ratio (established here
by the SVG's `viewBox`), when exactly one of width/height is `auto` and the other is definite,
the browser resolves the `auto` side using the intrinsic ratio, not the element's own `width`
attribute. This was confirmed directly via `getComputedStyle` mid-investigation: after fixing
the `.chart-wrap svg` collision but before adding the explicit inline width, the rendered width
was a ratio-derived number, not `totalWidth`. Both dimensions need to be definite for the
attribute-driven width to actually apply.

**Why a component-scoped CSS rule rather than modifying or removing `.chart-wrap svg`:** the
dashboard chart's `.chart-wrap svg { width: 100% }` rule is not wrong — it's correct for the
component it was written for. The bug was never "this rule is bad," it was "this rule
unknowingly also applies somewhere it was never meant to," which is a scoping problem, not a
correctness problem with the original rule. The fix therefore targets the candlestick chart
specifically (`.candlestick-scroll svg`) rather than touching a rule that's doing its job
correctly for its actual intended consumer.

## Consequences

- **A reusable lesson, not just a one-off fix:** a broad ancestor-plus-bare-tag CSS selector
  (`.chart-wrap svg`) creates a hidden dependency on every current *and future* descendant SVG,
  including ones added later via a non-portal modal — a structurally easy way to add a new
  descendant without anyone noticing it now shares styling with something unrelated. Worth
  treating as a standing caution for this codebase: before writing `.<section-class> <tag>` in
  `src/index.css`, check whether everything that could ever render under that section — including
  anything a button inside it might open — actually wants the same treatment.
- Two corrections were left visible in `CHANGELOG.md` rather than silently rewritten (Round 1's
  wrong claim that `.chart-wrap svg` was scoped elsewhere; Round 1's "not verified in a browser"
  caveat, since browser automation was in fact used by Round 3) — consistent with this project's
  established practice (`ROADMAP.md`'s Session #10/#12/#13 correction notes; `ADR-006`'s pointer
  to `EI-001`) of recording what was wrong rather than quietly fixing the record.
- Confirmed working at narrower desktop widths (1100–1200px), consistent with the original
  requirement's own wording rather than falling short of it: the brief specified "approximately
  80–120 candles... depending on viewport width" and "a normal desktop viewport" — both already
  scoping the target to typical widths rather than stating it as viewport-independent. At
  1100–1200px, visible count is 60–67; at ~1400px+ (where the target was actually verified
  against), it's 82–98. This is recorded as an observed, in-scope design characteristic — fixed
  candle width trading visible count for readability as the viewport narrows — not an unresolved
  gap against the target. See Alternatives Considered for why an auto-shrinking candle width was
  not built to close this instead.
- Confirmed no breakage when the browser window is resized while the modal is already open —
  `scrollLeft` clamps to the new valid range automatically (native browser behavior); the
  mount-only focus effect does not re-run on resize, which is a deliberate non-fix (see Open
  Questions) rather than an oversight.
- Live mode's actual data fetch remains unverified end-to-end in this environment (sandbox
  network restrictions block the market-data provider's domain). The fix is display-layer only
  and does not touch `buildLivePair.js`, whose own candle-count correctness was separately
  verified in Round 2, so there's no specific reason to expect different behavior in Live mode —
  but "no specific reason to expect a problem" is a weaker claim than the verified table in
  `CHANGELOG.md` makes for Demo mode, and is recorded as such rather than rounded up.

## Alternatives Considered

- **True virtualized rendering** (mounting only DOM nodes for candles near the visible range,
  the way TradingView itself handles very large histories) — considered and rejected for this
  package. At 300 (Demo) / 200 (Live) candles, rendering the full set as plain SVG elements is
  computationally trivial; virtualization's complexity (managing scroll position while
  prepending nodes, recalculating the Y-scale as the visible price range changes) would only be
  earned by a future "load deeper history" feature fetching candle counts in the thousands —
  which would also require touching Market Data Management, not just chart presentation.
- **Auto-expanding candle width to fill the viewport when the dataset is small, instead of a
  fixed width that may need scrolling even for small datasets** — considered, confirmed
  compatible with the current architecture (`candleW` is already state; a future version could
  compute an expanded width and call the existing setter), but deliberately not built this round,
  per explicit phasing agreed earlier in this package.
- **Fixing the CSS collision with higher specificity or `!important` at the point of use, rather
  than a rule scoped to `.candlestick-scroll svg` specifically** — rejected as the long-term
  pattern (though the actual fix is, in effect, a more specific scoped selector, which is a
  legitimate targeted fix, not `!important`). Specificity escalation without an ownership
  boundary just relocates the same "which rule wins" fragility rather than resolving it; scoping
  the rule to a class only this component uses is what actually prevents recurrence.
- **Shrinking the visible-candle target at narrow viewports by reducing candle width
  automatically** — not implemented, would blur into the deferred "auto-expand/minimum width"
  work above rather than being a scrolling-architecture concern; flagged as the natural place a
  future zoom/responsive-width feature would live, not solved here.

## Open Questions / Future Considerations

1. **Narrowed, not closed, by the post-Session #18 manual verification:** the automated pass used
   only synthetic wheel events and programmatic `scrollLeft` assignment; the manual verification
   added real, human-driven mouse scroll/drag, confirmed working in both directions. Genuine
   touch-drag (mobile/tablet) and trackpad two-finger horizontal scroll specifically remain
   untested by either pass. Both likely route through the same browser-native overflow-scroll
   mechanics already confirmed by mouse and wheel input, but that's still an inference for those
   two input methods specifically, not a direct observation.
2. Should the focus-scroll `useEffect` re-run on window resize (currently mount-only), or is
   leaving the user's scroll position alone during a resize actually the more correct behavior
   (not yanking their place if they've already scrolled left to review history)? No breakage
   either way, confirmed directly — this is a UX judgment call, not a bug, and not decided here.
3. Live mode's end-to-end behavior remains genuinely unverified per Consequences above — worth
   closing out with a real Live-mode browser check in an environment with the necessary network
   access, rather than carried forward indefinitely as an open item.
