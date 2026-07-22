# ADR-005: Asset Abstraction

**Status:** Accepted (Reconstructed) — documents the current implementation.
**Reconstruction note:** This file was found empty during Engineering Session #12's Phase 0
Capability Review. It has been reconstructed from `src/data/pairs.js`,
`src/analysis/buildLivePair.js`, and `src/components/PrescriptionPanel.jsx`. Whether
multi-asset support is actually a near-term goal is not established anywhere in
`PRODUCT_VISION.md` or `NORTH_STAR.md` — this is flagged as an open question below rather
than assumed.

---

## Context

PipDoctor supports exactly one asset class today: spot forex, across four hardcoded pairs
(`EURUSD`, `GBPUSD`, `USDJPY`, `AUDUSD`, defined in `pairMeta`, `src/data/pairs.js`). The
title "Asset Abstraction" implies the architecture anticipated needing to generalize beyond
this — this ADR documents what abstraction actually exists versus what would still need to
change to support a genuinely different asset class.

## Decision (as currently implemented)

There is no `Asset` or `Instrument` domain type. Instead, the abstraction that exists is a
**shared object shape contract**, not a class hierarchy:

- `src/data/pairs.js` produces static mock pair objects for demo mode.
- `src/analysis/buildLivePair.js` transforms real candle data (from Twelve Data) into an
  object with the **identical shape** — same field names, same structure — as the mock
  objects. This is stated directly in the module's own header comment: *"Turns a raw candle
  array into the same object shape as the mock pairs... so every existing component... works
  unchanged, whether the data is mock or live."*
- Every component (`VitalsPanel`, `ChartRead`, `ConfluencePanel`, `DiagnosisReport`,
  `PrescriptionPanel`) depends only on this shape, never on whether the data is mock or live,
  or on any asset-type field — because no asset-type field exists.

Asset-specific behavior (currently: only pip size and decimal rounding for JPY pairs vs.
all others) is handled by a repeated string check, **duplicated in three places**:

```javascript
const isJpy = id.includes("JPY");
```

appearing independently in `src/data/pairs.js`, `src/analysis/buildLivePair.js`, and
`src/components/PrescriptionPanel.jsx`, rather than being centralized or attached as a field
on `pairMeta`.

Volume is a second FX-specific assumption baked directly into the shared confluence list
(`buildLivePair.js`): it is permanently non-contributing because, as its own comment states,
"Spot forex has no reliable centralized volume."

## Responsibilities

**Owns:**
- Producing pair objects in the shared shape, from both `pairs.js` (mock data) and
  `buildLivePair.js` (live transform).
- Pip size and decimal rounding decisions per pair — currently via the duplicated
  `id.includes("JPY")` check.

**Explicitly does NOT own:**
- Diagnosis, confidence scoring, or confluence weighting. `buildLivePair.js` computes which
  confluences are "active," but the scoring itself is owned by `diagnosticEngine.js`
  (ADR-003).
- Any broker-specific or asset-class-specific trading rules — margin requirements, contract
  sizes, trading hours. None of these exist yet for any asset class, including forex.
- A declared asset-class taxonomy. Nothing in the data enumerates "this is FX" vs. some
  other class; asset identity is inferred entirely from the `id` string at each call site.

## Current / Future Consumers

**Current:**
- Every UI component that receives a pair object: `VitalsPanel`, `ChartRead`,
  `ConfluencePanel`, `DiagnosisReport`, `PrescriptionPanel`.
- `diagnosticEngine.js` — consumes the confluence list produced here.

**Future:**
- Any future non-FX asset integration would need this abstraction extended (see Open
  Questions) before it could have new consumers of its own.

## Rationale

The shape-contract approach (rather than a class hierarchy) follows **Canonicalize at the
Boundary**: `buildLivePair` normalizes live data into the same shape the rest of the app
already understood, so no downstream component needed to change when live data was added.
For a single asset class, this was a working, low-complexity decision consistent with
**Reality over Theory** — there was no second asset class to abstract against, so no
abstraction beyond a shared shape was built.

## Consequences

- The `id.includes("JPY")` check is a soft, string-convention-based form of asset
  classification. It works correctly only for the four pre-registered forex pairs it was
  written against, and because it is duplicated three times, a correction to JPY handling
  would need to be applied in three places rather than one.
- Adding a genuinely different asset class (equities, indices, crypto) would currently
  require changes in at least four places: `pairs.js`, `buildLivePair.js`,
  `PrescriptionPanel.jsx` (all three for pip/decimal handling), and likely the confluence
  list itself in `buildLivePair.js` (volume, and potentially session-hours assumptions that
  are implicitly FX-shaped). There is no single seam where "asset-specific" behavior is
  isolated today.
- `pairMeta` currently carries no `assetClass`, `pipSize`, or similar field — everything
  asset-specific is inferred from the `id` string at each call site rather than declared once.

## Alternatives Considered

Not recorded. No prior multi-asset design or class-hierarchy approach is referenced in
`SESSION_HISTORY.md` or `CHANGELOG.md` — this appears to be the original and only design
considered so far, built for the single asset class that existed.

## Open Questions / Future Considerations

1. **Is multi-asset support an actual near-term goal?** Neither `PRODUCT_VISION.md` nor
   `NORTH_STAR.md` mentions any asset class beyond forex. It's possible this ADR's title was
   written aspirationally, anticipating a direction that hasn't been validated as a real
   need. This is worth clarifying directly rather than assuming — per **Reality over
   Theory**, no further asset abstraction work should proceed until a genuine second asset
   class is a validated requirement.
2. If multi-asset support does become a real goal, should `pairMeta` gain an explicit
   `assetClass` / `pipSize` field as a small, low-risk increment now — before a second asset
   class forces a larger, more urgent refactor across three files? This is a case where
   "smallest meaningful increment" could reasonably argue either for doing it now (it's
   cheap and centralizes an already-duplicated check) or for waiting until a second asset
   class actually exists (avoiding speculative abstraction). Genuinely undecided; flagged for
   discussion rather than resolved here.
3. Should the confluence list itself vary by asset class (e.g., real volume weighting for
   assets where centralized volume exists), rather than volume being a permanent zero-weight
   placeholder as it is for FX today? Connects directly to the open question in ADR-003.
