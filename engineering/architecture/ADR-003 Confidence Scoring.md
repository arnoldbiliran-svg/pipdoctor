# ADR-003: Confidence Scoring

**Status:** Accepted (Reconstructed) — documents the current implementation.
**Reconstruction note:** This file was found empty during Engineering Session #12's Phase 0
Capability Review. It has been reconstructed from `src/engine/diagnosticEngine.js` and
`src/analysis/buildLivePair.js`. The scoring model itself is explicitly labeled illustrative
in its own source comments — that framing is preserved here rather than presented as a
finished design.

---

## Context

Product Vision pairs the "Diagnose" capability with "Confidence" and "Explainability."
Diagnosis needs to turn a set of technical signals into a single number a trader can act on,
and needs to explain, in plain language, why that number is what it is.

## Decision

Confidence is computed in `src/engine/diagnosticEngine.js` as the capped sum of fixed point
weights assigned to each "active" confluence signal, where "active" is determined upstream in
`src/analysis/buildLivePair.js`:

| Confluence | Points | Notes |
|---|---|---|
| Trend alignment (EMA20/50 + price) | 20 | |
| Reversal candle at swing zone | 20 | |
| Fibonacci 61.8% retracement | 15 | |
| Prior support / resistance | 15 | |
| Chart pattern (confirmed, direction-agreeing) | 15 | |
| EMA50 proximity | 10 | |
| RSI divergence | 10 | |
| Volume spike on reversal | 10 | always inactive for spot FX — see below |
| MACD cross | 5 | |

```javascript
confidence = Math.min(100, sum of points where active)
```

Downstream of confidence:

- **Bias:** if `confidence < 40`, bias is forced to `"Neutral"` regardless of trend;
  otherwise bias directly mirrors the pair's `trend` field (`"Bullish"`/`"Bearish"`/`"Neutral"`).
- **Stars:** `>=85 → 5, >=70 → 4, >=55 → 3, >=40 → 2, else 1`.
- **Action:** one hardcoded sentence per (bias, confidence≥70) combination — see ADR-004,
  since this is really a Prescription concern living inside the Diagnose module.
- **Risk level:** computed independently of confidence, from `newsRisk` and proximity to a
  key price level.
- **Explanation:** one prose sentence listing which confluences are active by name, plus the
  numeric confidence — this is the entirety of the "explainability" surfaced to the trader
  today (`buildExplanation` in `diagnosticEngine.js`).

## Responsibilities

**Owns:**
- Computing the confidence score from the set of active confluences.
- Deriving bias, star rating, and risk level from confidence and pair data.
- Producing the plain-language explanation string shown to the trader.

**Explicitly does NOT own:**
- Determining *which* confluences are active — that judgment is made upstream, in
  `buildLivePair.js` (live data) and `pairs.js` (mock data).
- Recommending trader action. `deriveAction()` currently lives in this same file
  (`diagnosticEngine.js`), but conceptually it is a Prescription responsibility — see
  ADR-004, which documents this as an unresolved boundary blur rather than an intentional
  ownership decision.
- Position sizing or risk:reward math. `calcPositionSize`/`calcRR` also currently live in
  `diagnosticEngine.js` but belong to Prescription for the same reason.
- Persisting confidence or comparing it over time — that's Signature/Case territory, not
  Diagnose's.

## Current / Future Consumers

**Current:**
- `DiagnosisReport.jsx` — displays confidence, stars, bias, risk level, and explanation.
- Journal (via `App.jsx`) — records confidence, stars, bias, and action text at the moment
  of logging.

**Future:**
- Clinical Analytics — would need historical confidence values to check calibration (e.g.,
  "when confidence was 80%+, how often did it actually win?").
- A dedicated Prescription Engine — would take Diagnosis output (confidence, bias) as an
  explicit input, rather than Diagnosis emitting a prescription-shaped `action` string
  itself as it does today.

## Rationale

The weights themselves are explicitly marked in the source as provisional. The exact comment
in `diagnosticEngine.js` reads:

> "Weights here are illustrative starting points — meant to be replaced by weights derived
> from real backtests over time."

This was a deliberate, acknowledged placeholder decision, not an oversight: it let Diagnose
ship and be usable before any backtest-driven weight calibration existed. Volume is
permanently non-contributing for spot FX (`hasVolume` is effectively always `false`) because,
per `buildLivePair.js`, "Spot forex has no reliable centralized volume" — kept in the list as
an honest placeholder rather than removed, so the confluence list can gain real weight the
moment volume data becomes available for a future non-FX asset.

## Consequences

- The scoring model is static and hand-tuned, not statistically validated against real
  outcomes. `src/analysis/backtest.js` exists and can replay history, but nothing currently
  feeds backtest results back into these weights.
- Bias direction and the "trend" confluence both derive from the same underlying `trend`
  computation in `buildLivePair.js` (EMA20/50 vs. price). Confidence and bias are therefore
  not fully independent signals — a change in trend simultaneously changes both whether the
  "trend" confluence is active *and* which direction bias points, before confidence is even
  summed. This is a real coupling in the current design, not a bug, but worth naming since it
  means confidence isn't a pure, trend-independent probability.
- The only explainability surfaced to the trader is a prose sentence naming active
  confluences — there is no visible per-confluence weight breakdown (e.g., "+20 trend, +15
  fib...") in the UI, despite the underlying data (`diagnosis.active`) already carrying each
  confluence's `points` and `label`.

## Alternatives Considered

Not recorded — no prior scoring model is referenced in `SESSION_HISTORY.md` or `CHANGELOG.md`;
this appears to be the original design.

## Open Questions / Future Considerations

1. What is the trigger condition for moving from illustrative weights to backtest-derived
   weights? None is currently documented. This plausibly depends on the Clinical Analytics
   capability (Roadmap) reaching maturity first.
2. Should the UI expose the existing per-confluence point breakdown (`diagnosis.active`
   already contains it) rather than only a summarized sentence? This looks like a low-cost
   UX improvement that doesn't require any new domain capability — flagged for consideration,
   not decided here.
3. Should confidence and bias be decoupled from a shared `trend` input, so that confidence
   scoring doesn't implicitly double-count trend direction? Not raised or resolved previously.
4. Should the always-zero volume confluence be removed for spot FX pairs rather than kept as
   a visible-but-inactive placeholder? Connects to the Asset Abstraction question in ADR-005.
