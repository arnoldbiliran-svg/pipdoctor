# PipDoctor – Current Engineering State

> **Repository Snapshot**
>
> This document captures the current state of the PipDoctor project at the time of handoff.
> It is intended to help a new engineering assistant quickly understand what already exists,
> what has been validated, and where the project should continue.

---

# Project Status

Current Status:

**Foundation Phase**

The project is transitioning from application-first development toward a domain-driven engineering platform.

Recent work has focused on introducing core domain concepts before building higher-level capabilities.

---

# Engineering Operating System

Engineering follows **EOS v1.0**.

Each sprint proceeds through the following phases:

0. Capability Review
1. Validation
2. Implementation Planning
3. Implementation
4. Local Validation
5. Engineering Review
6. Sprint Closeout

The EOS has been validated through multiple completed engineering sessions.

---

# Completed Engineering Sessions

## Session #07

Capability:

Opportunity Identity v1

Result:

Introduced the first stable domain identifier.

Canonical format:

```
PAIR:BIAS

Example:

EURUSD:BULLISH
```

Purpose:

Answers:

> "What opportunity is this?"

Implementation:

```
src/lib/opportunityIdentity.js
```

Integrated into journal logging.

---

## Session #08

Capability:

Opportunity Signature v1

Result:

Introduced a deterministic representation of the current diagnostic state.

Purpose:

Answers:

> "What does this opportunity currently look like?"

Implementation:

```
src/lib/opportunitySignature.js
```

Important:

This capability had **no application-level consumer** at the time of Session #08.

Following EOS, the module was intentionally **not integrated** into App.jsx because no existing capability derived immediate value from it.

This decision was deliberate and validated during engineering review.

**Correction (identified in Session #09):** the original implementation trimmed but did not uppercase
`bias`, so signatures built from the Diagnosis engine's mixed-case bias values (`"Bullish"`, `"Bearish"`,
`"Neutral"`) did not match this document's documented canonical representation. Because Signature had no
consumer yet, this was latent rather than active technical debt — but it was real, and it was corrected as
a prerequisite to Opportunity Similarity in Session #09. See Session #09 below and `SESSION_HISTORY.md`.

---

## Session #09

Capability under review:

Opportunity Similarity v1

Result:

**Deferred.** Opportunity Similarity entered EOS Phase 0/1 (Capability Review and Validation) and did not
proceed to implementation. This is recorded as a successful EOS outcome, not an incomplete sprint: the
architecture, not prior investment, determined the next step.

Two findings emerged during review:

1. No existing application capability asks the question Opportunity Similarity would answer. The
   application's actual unmet need — "Have I already logged this opportunity?" — is already fully
   answered by exact Opportunity Identity matching, requiring no comparison capability at all.
2. Opportunity Similarity's own responsibility was underspecified. "Are these identical?", "How similar
   are they?", and "How should they be classified?" are three distinct contracts, and without a concrete
   consumer there was no objective basis for choosing among them.

Opportunity Similarity remains in `ROADMAP.md` and `DOMAIN_MODEL.md` under Planned status, eligible for
promotion once a legitimate consumer is identified.

Prerequisite refinements validated and kept (independently justified, not contingent on Similarity):

- `src/lib/opportunitySignature.js` — `bias` is now canonicalized to uppercase, fulfilling Opportunity
  Signature's own pre-existing documented contract. See Session #08 correction, above.
- `engineering/bootstrap/DOMAIN_MODEL.md` — Confluence key examples corrected to match
  `src/data/pairs.js`.

A new principle was articulated during this review and recorded in `DOMAIN_MODEL.md`:

> **Prefer the simplest domain concept that completely answers the current business question.**

See `SESSION_HISTORY.md` for the full narrative of this review.

---

## Session #10

Capability:

Opportunity Lookup v1

Result:

Introduced exact-match lookup of Opportunity Identity against Journal history.

Purpose:

Answers:

> "Has this Opportunity Identity already been logged?"

Implementation:

```
src/lib/opportunityLookup.js
```

Deliberately excluded from scope, confirmed during Capability Review:

- Opportunity Similarity (graded or fuzzy matching)
- Case matching
- Opportunity evolution over time

Integration:

Integrated into `App.jsx` and `DiagnosisReport.jsx` as a passive, non-blocking indicator. It does not
disable or alter the logging action — it only informs the trader that the currently displayed opportunity
has prior journal entries. This is the first capability since Opportunity Identity (Session #07) to reach
application-level integration.

Validated finding:

Opportunity Lookup required only Opportunity Identity. It did not depend on Opportunity Signature, and it
did not surface a need for Opportunity Similarity. `ROADMAP.md`'s and `DOMAIN_MODEL.md`'s dependency
diagrams, which had implied a strictly linear chain, were corrected to reflect this.

---

## Session #12

Capability review conducted:

Full-vision Capability Review (Product Vision / North Star vs. implementation), independent of the
per-module reviews in Sessions #09–#11.

Result:

Identified five vision-vs-implementation gaps, classified by category: Case / Case Lifecycle (Core
Domain), Prescription as its own domain module (Core Domain), Clinical Analytics / pattern recognition
(Core Domain, correctly sequenced after Case), Confidence Scoring explainability (UX / Supporting
Infrastructure), and emotional-discipline features (Future Enhancement, not yet on the Roadmap at all).

Documentation reconstructed:

`ADR-001` through `ADR-005` (`engineering/architecture/`) and all four `engineering/standards/*.md` files
were found empty and were reconstructed from the actual implementation — not invented — each carrying a
`Reconstruction note` naming its source. `Responsibilities` and `Current/Future Consumers` sections were
added to all five ADRs for consistency and to support dependency analysis going forward.

Capability implemented:

**Case History v1** — see below and `ADR-006 Case History.md`.

EOS Phase 1 Validation directly tested whether Opportunity Similarity is a genuine prerequisite for a Case
capability, rather than accepting the Roadmap's previously stated dependency. Finding: it is not, for this
scope. The unmet need (seeing how a repeated Opportunity Identity's diagnostic state evolves) is fully
answered by grouping existing Journal entries by exact Identity — which `findOpportunityMatches()`
(Opportunity Lookup, Session #10) already does. Comparing *different* Identities (Similarity's actual job)
was not required. `ROADMAP.md`'s dependency graph was corrected accordingly; see `ADR-006` for the full
validation record.

Capability:

Case History v1

Purpose:

Answers:

> "How has this Opportunity Identity's story unfolded across the entries logged against it?"

Implementation:

```
src/lib/caseHistory.js
```

Depends only on Opportunity Identity and the existing Journal (via `getTrustedHistory` and
`findOpportunityMatches`) — not Opportunity Signature, not Opportunity Similarity.

Integration:

Integrated into `App.jsx` and `DiagnosisReport.jsx`, extending the existing Opportunity Lookup indicator
(Session #10) with a confidence trend, rather than introducing a new UI surface. `status` is computed and
available on the returned object but not yet surfaced in the UI — no consumer for it exists yet
(`Creation ≠ Integration`), the same discipline Opportunity Signature followed in Session #08.

Deliberately excluded from scope, confirmed during Validation and Implementation Planning:

- Comparing *different* Opportunity Identities (cross-Identity continuity) — remains Planned, may depend
  on Opportunity Similarity.
- The formal Case Lifecycle state machine (open/improving/deteriorating/resolved/archived) — `status` here
  is a lighter, unrelated v1 label, not an early version of that state machine.
- Splitting a recurring Identity into separate sequential cases if it resolves and is logged again later —
  v1 treats all entries sharing an Identity as one continuous case regardless of time gaps.

## Session #13

Capability introduced:

**Prescription v1** — see `ADR-007 (The Prescription Domain)` for the full design record. Began as a
narrower request (structure the Suggested Action, let risk influence it) and grew, through explicit design
discussion, into a first-class domain concept: Prescription answers "how to act," distinct from
Recommendation ("whether to act"), and is a frozen, immutable snapshot — the same family as Opportunity
Signature, not the same family as Case History's live-recomputed summary.

EOS Phase 1 Validation tested, and disproved, the Roadmap's prior implicit assumption that a Prescription
capability would need Case Lifecycle or Opportunity Identity — Prescription v1 depends only on live
Diagnosis output. `ROADMAP.md`'s "Prescription Engine" entry was split into **Prescription v1
(Implemented)** and the broader **Prescription Lifecycle (Planned)**, mirroring the Case Engine split from
Session #12. `ADR-004 (Prescription Lifecycle)` received a follow-up note rather than a rewrite — it
continues to correctly describe the still-unbuilt lifecycle capability; Prescription v1 needed its own ADR
because it is a different, now-implemented, capability.

Implementation:

```
src/lib/prescription.js
```

Depends only on Diagnosis output (`bias`, `confidence`, `riskLevel`, active confluences). Does not depend
on Opportunity Signature, Similarity, or Case History.

Deliberately excluded from v1 scope, confirmed during validation and planning:

- Position Size and Risk:Reward — Derived Metrics, computed live from Prescription's frozen fields, never
  stored redundantly (verified: `calcRR` is a pure, lossless function of `entry`/`stop`/`target` alone;
  `calcPositionSize` requires trader capital inputs that are not intrinsic to the market setup).
- Migrating `entry`/`stop`/`target` out of their existing top-level Journal Entry fields into the new
  `prescription` object — architectural alignment, not a dependency of the validated capability. Explicitly
  deferred; Prescription v1 keeps the domain's final name from day one regardless.
- Any risk-driven override of `recommendation` — `riskFlag` is a modifier only. If the future Evidence
  Engine later shows risk-flagged recommendations underperform, that would be the evidence to justify an
  override; none exists yet.
- Trader Decision (`traderAction: "entered" | "skipped"`) — reserved in the eventual data model, not built.

Integrated into `App.jsx` (`handleLog()`) and `JournalPanel.jsx`, closing the original gap this session
started from: the recommendation was already being recorded, just never surfaced or structured.

## Session #14

Two closely related increments, the second discovered directly by validating the first.

**FX Instrument Expansion:** `pairMeta` (Live-mode configuration) expanded from 4 to 16 pairs. Demo mode's
hand-authored `pairs` array deliberately left at 4 — extending it would require authoring believable
market scenarios per pair, a content task disproportionate to "expand the pair list," and out of scope by
explicit agreement. Verified that every consumer of the pair list (`buildLivePair.js`, `newsRisk.js`, the
pair selector, `useLiveMarketData.js`) already generalizes to an arbitrary pair list with zero changes
required.

**Live/Demo Pipeline Separation:** Phase 4 validation of the FX expansion found a real regression —
selecting any newly-added pair crashed the app (`Cannot read properties of undefined (reading
'confluences')`). Root cause, confirmed by tracing the exact data flow rather than assumed: `pair = live ?
liveData[selectedId] ?? mockPair : mockPair` treated `mockPair` as an implicit, undocumented loading-state
placeholder — an assumption that only held while `pairMeta` and `mockPairs` stayed in lockstep. Rather than
patch around the crash, Live mode's dependency on Demo fixtures was removed entirely: `pair = live ?
liveData[selectedId] : mockPair`, with the diagnostic board rendering only once a real `pair` exists, and
`StatusBanner.jsx` rewritten to an explicit Loading/Error/Available model, replacing the old
`usingFallback`/"showing demo data instead" messaging.

This leaves Demo mode as a genuinely isolated, self-contained pipeline for the first time — and is
recorded here as the deliberate first step toward Demo's longer-term evolution into a Scenario Simulator,
a direction discussed but explicitly not built toward yet.

Verified, via direct tracing rather than assumption, that no code path could display a previously-selected
pair's diagnosis after switching to a new one — `pair` has no independent state and is recomputed fresh
from `selectedId` every render.

**Known follow-up, deliberately deferred, not fixed in this session:** `useLiveMarketData.js`'s `error`
state is shared, not keyed per-pair, and can outlive the pair it belongs to when a cache-hit skips clearing
it — a presentation issue, not a data-correctness one, tracked as its own future increment.

## Session #15

Capability introduced, explicitly classified as engineering infrastructure, not a product capability — no
ADR, no Roadmap entry, per direct instruction:

**PipDoctor Developer Toolkit (PDT)** — three small, dependency-free Node scripts (`start-pipdoctor`,
`verify-pipdoctor`, `status-pipdoctor`) under `scripts/`, intended as the canonical engineering entry point
going forward, superseding raw `npm run dev`/`npm run build` invocations for both human and AI
collaborators. Deliberately self-contained rather than sharing a helper module — "duplication first,
abstraction second," per explicit instruction; a shared `lib/checks.mjs` remains a valid future extraction
if real duplication pain emerges.

`start-pipdoctor` is the one command with a deliberate, non-obvious behavioral commitment: it runs a full
production build before launching the dev server, and refuses to start if the build fails — favoring
engineering consistency over startup speed while the project is evolving quickly. Verified directly, not
assumed: intentionally broke the build and confirmed `start-pipdoctor` exits without ever reaching
`npm run dev`.

> **Update (Session #17):** the toolkit grew to five scripts (`checkpoint-pipdoctor` and
> `restore-pipdoctor` added) and the "no shared helper module" decision above was explicitly
> superseded — not silently reversed — once real duplication across five scripts arrived. All
> five were also standardized on Bash (two of the three above were originally Node). See
> `GIT_STANDARD.md`'s PDT section and `SESSION_HISTORY.md` Session #17 for the full account;
> this Session #15 entry is left as originally written above, since it was accurate for what
> existed at the time.

Phase 0 review for this capability surfaced a significant, previously undiscovered finding, unrelated to
the toolkit itself: an entire second documentation set (`docs/00–19` plus a frozen "Engineering Handbook
v1.0") exists, inconsistent with `engineering/`'s actively-maintained bootstrap/architecture/standards
docs — e.g. `docs/10-Repository-Guidelines.md` states no Git repository exists, and `docs/16-
Troubleshooting.md` documents the demo-fallback behavior Session #14 deliberately removed. Recorded as an
observation, per explicit instruction not to reconcile or rewrite `docs/` during this increment.

---

# Current Domain Model

The following concepts are now considered part of the platform's domain language.

## Opportunity

Represents a trading setup currently under evaluation.

---

## Opportunity Identity

Responsibility:

Stable identification.

Question answered:

```
What opportunity is this?
```

Canonical representation:

```
EURUSD:BULLISH
```

---

## Opportunity Signature

Responsibility:

Describe the current diagnostic state.

Question answered:

```
What does this opportunity currently look like?
```

Representation:

```javascript
{
    bias: "BULLISH",
    evidence: [
        "fib",
        "rsi",
        "trend"
    ]
}
```

Properties:

• deterministic

• immutable

• presentation-independent

• no persistence responsibility

• no similarity responsibility

---

## Opportunity Lookup

Responsibility:

Retrieve the Journal history associated with an Opportunity Identity.

Question answered:

```
What Journal history is associated with this Opportunity Identity?
```

`exists` and `count` are specific questions answered by that same history, not separate responsibilities.
Today's mechanism is exact-match equality against `localStorage`-backed entries; the responsibility itself
is independent of that mechanism.

Representation:

```javascript
findOpportunityMatches(entries, "EURUSD:BULLISH")
// -> matching journal entries, or []
```

Properties:

• deterministic

• pure — exact matching only, no comparison or scoring

• depends only on Opportunity Identity

• integrated at the application level (Session #10)

---

## Case History v1

Responsibility:

Summarize, at read time, how a single Opportunity Identity's Journal history has unfolded.

Question answered:

```
How has this Opportunity Identity's story unfolded across the entries logged against it?
```

Representation:

```javascript
buildCaseHistory(matchedEntries, "EURUSD:BULLISH")
// -> { opportunityId, events, firstLoggedAt, lastLoggedAt, status, trend } | null
```

Properties:

• computed, not persisted — derived from existing Journal entries, no new storage

• depends only on Opportunity Identity and the Journal (via Opportunity Lookup)

• no similarity responsibility — does not compare across different Opportunity Identities

• no lifecycle-state-machine responsibility — `status` is a lighter, unrelated v1 label

• integrated at the application level (Session #12), extending the existing Opportunity Lookup indicator

---

## Prescription v1

Responsibility:

Represent the complete treatment plan PipDoctor recommended for a logged Opportunity, frozen at the
moment of logging.

Question answered:

```
What did PipDoctor actually prescribe at that moment — and how, distinct from whether?
```

Representation:

```javascript
buildPrescription(diagnosis)
// -> { recommendation, riskFlag, reasoning, displayText, color, entry, stop, target }
```

Properties:

• immutable, frozen at logging time — same family as Opportunity Signature, not Case History

• depends only on Diagnosis output — no dependency on Identity, Case History, or Case Lifecycle

• Recommendation ("whether to act") is one field inside Prescription ("how to act"), not a synonym for it

• no Position Size or Risk:Reward responsibility — Derived Metrics, computed live, never frozen

• no risk-override responsibility — `riskFlag` is a modifier, never changes `recommendation`

• Entry/Stop/Target remain top-level Journal Entry fields for this increment, by deliberate choice —
  architectural alignment with `ADR-007`'s full definition, not a dependency of this increment

• integrated at the application level (Session #13), extending the existing Opportunity Lookup indicator
  with a structured, colored recommendation display

---

# Engineering Principles

The following principles have emerged through implementation.

## Reality over Theory

Validate against the current architecture before introducing new abstractions.

---

## Smallest Meaningful Increment

Each sprint introduces only one new capability.

---

## Canonicalize at the Boundary

Domain modules normalize incoming data and expose one authoritative representation.

Presentation layers remain responsible for formatting.

---

## Creation ≠ Integration

A domain concept may exist before the application depends on it.

Integration occurs only when a legitimate consumer exists.

---

## Validate Domain First

Representation precedes persistence.

Storage decisions are implementation concerns.

Domain decisions come first.

---

# Current Roadmap

High level roadmap (corrected three times now — see `ROADMAP.md` for the full explanation of each
correction):

```
Opportunity Identity
        │
        ├──────────────────┬──────────────────────┐
        ▼                  ▼                       │
Opportunity Signature   Opportunity Lookup v1       │
        │                (complete, integrated)     │
        ▼                  │                        ▼
Opportunity Similarity      └───────────────►  Case History v1
   (Planned — no                                (complete, integrated)
    validated consumer)                                │
                                                        ▼
                                              Case Engine (broader) /
                                              Case Lifecycle
                                              (Planned — may depend on
                                               Opportunity Similarity)

Diagnosis (pre-existing)
        │
        ▼
Prescription v1
(complete, integrated — depends only on Diagnosis,
 NOT on Identity, Case History, or Case Lifecycle)
        │
        ▼
Prescription Lifecycle (broader)
(Planned — may depend on Case Lifecycle;
 not validated, not assumed)
```

Identity, Signature, Lookup, Case History v1, and Prescription v1 are all complete. Lookup, Case History,
and Prescription are all integrated at the application level.

Opportunity Similarity was reviewed in Session #09 and deferred pending a validated consumer. Session #10
confirmed Lookup did not create that consumer. Session #12 confirmed Case History v1 did not need it
either — only the broader, not-yet-built Case Engine capability (cross-Identity continuity) may still
depend on it. Session #13 separately confirmed Prescription v1 depends on none of the Identity/Case
branch at all — it sits on its own root, fed only by Diagnosis.

The next candidate capability is not yet declared. It is subject to its own Phase 0 Capability Review.

**Note on scope:** the FX Instrument Expansion, Live/Demo Pipeline Separation (Session #14), and the
PipDoctor Developer Toolkit (Session #15) do not appear above. The first two were a scope/configuration
expansion and an architectural correction, respectively — neither introduced a new domain concept
requiring its own Roadmap entry. PDT is explicitly classified as engineering infrastructure, not a product
capability, and is deliberately excluded from this Roadmap by direct instruction — see `engineering/
standards/GIT_STANDARD.md` for its documentation instead.

---

# Current Repository Status

Completed:

✓ Opportunity Identity (integrated)

✓ Opportunity Signature (not yet integrated)

✓ Opportunity Lookup v1 (integrated)

✓ Case History v1 (integrated)

✓ EOS v1.0

✓ CHANGELOG established

✓ Engineering bootstrap documentation

✓ Architecture Decision Records (`ADR-001`–`ADR-011`, `engineering/architecture/`)

✓ Engineering Standards (`CODING_STANDARD.md`, `DOCUMENTATION_STANDARD.md`, `GIT_STANDARD.md`,
  `UI_GUIDELINES.md`, `engineering/standards/`)

✓ Prescription v1 (integrated)

✓ FX Instrument Expansion (Live mode: 16 pairs; Demo mode: unchanged at 4, by deliberate scope decision)

✓ Live/Demo Pipeline Separation (Live mode no longer depends on Demo fixtures at all)

✓ Candlestick Chart Scrolling Architecture (`ADR-009`) — fixed-width candles, genuine DOM overflow
  scrolling, root-caused a CSS descendant-selector collision that two earlier rounds of work couldn't
  have fixed because neither touched the actual cause. Live mode's end-to-end data fetch not verified in
  this environment (network-restricted sandbox) — see `ADR-009` Consequences.

✓ Diagnosis Explainability Surface (`ADR-010`) — `ConfluencePanel.jsx` restructured into "Contributing
  Signals" / "Signals Evaluated but Not Present," closing `ADR-003`'s Open Question #2. Phase 0 found the
  panel already existed and was already wired in; this was a refinement, not a new component. No changes
  to `diagnosticEngine.js`, scoring, or weights — presentation-only, verified across four real-browser
  cases (high-confidence, mixed, Neutral/near-zero, and a synthetic zero-active empty-state check).

✓ Evidence Snapshot v1 (`ADR-011`) — `buildEvidenceSnapshot(pair)` (`src/lib/evidenceSnapshot.js`), a
  pure, allow-listed, producer-independent builder mirroring `opportunitySignature.js`; Journal Entry's
  first consumer. Deep-frozen at creation; `updateEntry()` replaced with narrow `recordOutcome()`.
  `basis.indicatorsComputed` (Session #22) disambiguates `macdCross`/`rsiDivergence`/`engulfDirection`'s
  `null` — a single producer-level fact, not three independent evaluation states. No changes to
  `diagnosticEngine.js`, `chartPatterns.js`, `patterns.js`, `backtest.js`, scoring, weights, or confidence
  semantics. Does not depend on `EI-001`. Backtester producer-independence verified without wiring
  persistence — see Sessions #21–#22.

Engineering infrastructure (not a product capability — no Roadmap or Domain Model entry, by explicit
classification):

• PipDoctor Developer Toolkit (PDT) — `start-pipdoctor`, `verify-pipdoctor`, `status-pipdoctor`,
  `checkpoint-pipdoctor`, `restore-pipdoctor` (Session #17 added the latter two — see that session's entry;
  Session #20 fixed a real archive-contamination bug in `checkpoint-pipdoctor` — see that session's entry)
  (`scripts/`). Documented in `engineering/standards/GIT_STANDARD.md`, not this Roadmap.

Maintenance (not a capability — no Roadmap or Domain Model entry):

• Trusted History Consolidation. `DOMAIN_MODEL.md` formalized Journal Entry as a Core Domain Concept
  (previously referenced in vocabulary lists without being defined), and `useJournal.js` outcome statistics
  moved to `getTrustedHistory(entries)`. This happened between Sessions #11 and #12 but was never
  cross-referenced from this document or `SESSION_HISTORY.md` until Session #13 found and corrected a
  stale claim that repeated the pre-fix state as if still current — see `SESSION_HISTORY.md`'s "Evolution
  of the Domain" section for the full correction. See `CHANGELOG.md` for the original record.

• Outcome record consolidation. `useJournal.js` and `backtest.js` had independently duplicated the same
  win/loss/decisive computation; both now share `src/analysis/outcomeRecord.js`. Behavior unchanged. See
  `CHANGELOG.md` ("Maintenance — Outcome Record Consolidation") for the full record.

Still empty, not yet reconstructed (flagged for a future pass):

• `engineering/architecture/COMPONENTS.md`, `DATA_FLOW.md`, `DOMAIN_MODEL.md`

• `engineering/releases/DEPLOYMENT.md`, `RELEASE_PROCESS.md`, `VERSIONING.md`

A second, older documentation set exists and is inconsistent with the above (found during Session #15's
Phase 0 review, recorded as an observation, not reconciled per explicit instruction):

• `docs/00`–`19` plus a frozen "Engineering Handbook v1.0" (docx/pdf), covering Sessions #01–#08 only.
  Contains real, still-useful reference material alongside confirmed-stale entries (e.g. `docs/10` states
  no Git repository exists; `docs/16` documents the demo-fallback behavior Session #14 removed).
  `README.md` at the repository root has at least one of the same stale claims. Reviewing and reconciling
  this set is its own future documentation-maintenance task, not yet scheduled.

Pending:

• Opportunity Similarity (deferred Session #09 — awaiting validated consumer)

• Case Engine (broader capability — cross-Identity continuity)

• Case Lifecycle

• Prescription Lifecycle (broader capability — position/broker state, scale/close/reassess)

• ~~Clinical analytics / Evidence Engine naming decision (raised Session #13, deliberately deferred)~~
  — **Resolved Session #16.** Not a naming collision after all: Evidence and Clinical Analytics are
  layered, not competing — Evidence is the per-record layer (one historical Diagnosis/Prescription, its
  Confluence basis, and its eventual Outcome, immutable once recorded); Clinical Analytics is the
  aggregate layer computed over many Evidence records. See `ADR-008 (Evidence and Clinical Analytics)`.
  Both remain Planned — this resolved the name and the boundary between them, not the implementation.

• `pairMeta`/`demoPairs` file split (agreed Session #14, deliberately deferred as its own increment)

• Stale `error` state fix in `useLiveMarketData.js` (found Session #14, deliberately deferred)

---

# Guidance for Future Engineering Sessions

When beginning a new session:

1. Read README_FIRST.md

2. Read this document.

3. Continue from the next roadmap capability.

Do not redesign completed capabilities unless validation reveals a genuine architectural issue.

Favor incremental evolution over speculative architecture.

---

# Last Validated State

Engineering Session:

**#15**

Status:

**Complete — Prescription v1 implemented, FX Instrument Expansion and Live/Demo Pipeline Separation
implemented, PipDoctor Developer Toolkit (PDT) implemented.** Three sessions, each closing with its own
Phase 4/5: Session #13 (Prescription v1, `ADR-007`), Session #14 (FX expansion, plus the Live/Demo
separation found necessary during its own Phase 4 validation), Session #15 (PDT, classified as engineering
infrastructure — no ADR, no Roadmap entry, by explicit instruction). See `SESSION_HISTORY.md` for the full
narrative of each.

Architecture Status:

Changed twice since Session #12: **Prescription v1** (`src/lib/prescription.js`) added, integrated into
`App.jsx` and `JournalPanel.jsx` — `ADR-007 (The Prescription Domain)` records the full decision; `ADR-004`
received a follow-up note rather than a rewrite. Separately, `App.jsx`'s pair-resolution logic changed
structurally (Live mode no longer falls back to Demo fixtures under any condition) and `StatusBanner.jsx`
was rewritten to an explicit Loading/Error/Available model. No ADR was written for the Live/Demo
separation — it is an implementation correction, not a new domain concept.

Known Technical Debt:

**One new item, found and deliberately deferred, not fixed, during Session #14:** `useLiveMarketData.js`'s
`error` state is shared, not keyed per-pair, and a cache-hit early return can skip clearing it — a stale
error message can outlive the pair it belongs to. Presentation issue, not a data-correctness one. Tracked
as its own future increment, per explicit instruction to keep it separate from the session that found it.

One item agreed but not yet executed: the `pairMeta`/`demoPairs` file split (Session #14) — still
deliberately deferred, still open. The Evidence Engine vs. Clinical Analytics Roadmap naming decision
(Session #13) was resolved in Session #16 — see `ADR-008 (Evidence and Clinical Analytics)` — and is no
longer open; both concepts remain unimplemented (Planned), only their names and boundary were decided.

A significant documentation finding from Session #15, not itself technical debt in the code: a second,
older documentation set (`docs/00`–`19`, plus a frozen "Engineering Handbook v1.0") exists, contains
confirmed-stale claims (git non-existence, removed demo-fallback behavior), and has not been reconciled
with `engineering/`'s actively-maintained docs. Recorded as an observation; reconciling it is its own
future documentation-maintenance task, explicitly out of scope for the sessions that found it.

All items previously recorded through Session #12 remain as previously documented (see prior session
history for detail, not repeated here).

---

# Next Expected Session

No session is scheduled. Sessions #13–#15 completed Prescription v1, the FX Instrument Expansion, the
Live/Demo Pipeline Separation, and the PipDoctor Developer Toolkit, together with their documentation.
Active development is intentionally paused again until a genuine need drives the next capability.

The next session should begin only when one of the following occurs — not on a schedule, and not because
a Planned capability is next in the Roadmap's list:

1. A genuine trading workflow exposes a new unmet need.
2. Real usage of PipDoctor reveals friction or missing behavior.
3. A refinement of the Product Vision introduces a capability not yet represented in the domain.

When one of those occurs, begin with EOS Phase 0 — Capability Review, conducted directly against the
repository as it exists at that time, the same discipline applied in every session since #11. No candidate
should be pre-declared, including Opportunity Similarity, the broader Case Engine (cross-Identity
continuity), Case Lifecycle, and Prescription Lifecycle — each remains Planned, not queued.

Several small, already-agreed items remain genuinely available to pick up independently of any new
capability decision, whenever convenient:

- The `pairMeta`/`demoPairs` file split (Session #14).
- The stale shared `error` state fix in `useLiveMarketData.js` (Session #14).
- ~~The Evidence Engine vs. Clinical Analytics Roadmap naming decision (Session #13).~~ Resolved Session
  #16 — see `ADR-008`. Evidence (per-record) and Clinical Analytics (aggregate-over-Evidence) remain
  Planned implementation work, now unblocked by a settled name and boundary.
- Reconstructing the still-empty `engineering/architecture/{COMPONENTS,DATA_FLOW,DOMAIN_MODEL}.md` and
  `engineering/releases/*.md`.
- Reviewing and reconciling the older `docs/` documentation set found during Session #15.

