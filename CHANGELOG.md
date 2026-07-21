# Changelog

All notable changes to PipDoctor are documented in this file.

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
