# ADR-007: The Prescription Domain

**Status:** Accepted (Reconstructed) — documents the current implementation, which is
incomplete relative to its own narrative.
**Reconstruction note:** This file was found missing from `engineering/architecture/` during
a workspace synchronization check, despite being extensively cross-referenced as an existing,
Accepted decision in `ADR-004 Prescription Lifecycle.md`, `engineering/bootstrap/
CURRENT_STATE.md`, `engineering/bootstrap/SESSION_HISTORY.md`, and `engineering/bootstrap/
ROADMAP.md`. It has been reconstructed from those four sources plus the actual implementation
(`src/lib/prescription.js`, `src/components/PrescriptionPanel.jsx`, `src/App.jsx`,
`src/components/JournalPanel.jsx`, `src/components/DiagnosisReport.jsx`,
`src/engine/diagnosticEngine.js`). Sections describing what the four narrative documents
explicitly say are reconstructed *from those documents*. One material discrepancy surfaced
during reconstruction — see the callout immediately below and **Consequences** — and is
recorded rather than silently resolved, consistent with how `ADR-004` and `ADR-005` each
flagged their own gaps between title and implementation.

**Reconstruction discrepancy — read before relying on "integrated" claims elsewhere:**
`SESSION_HISTORY.md` ("Integrated into `App.jsx` and `JournalPanel.jsx`, closing the gap this
session started from"), `ROADMAP.md` ("integrated at the application level (Session #13)"),
and `CURRENT_STATE.md` ("✓ Prescription v1 (integrated)") all state that Prescription v1 is
wired into the application. Direct inspection of the current source does not support this:
`buildPrescription` (`src/lib/prescription.js`) has no importers anywhere in `src/` — not in
`App.jsx`, not in `JournalPanel.jsx`, not in `useJournal.js`. `App.jsx` imports and renders
only `PrescriptionPanel.jsx`, which is the pre-existing risk-sizing calculator `ADR-004`
already described *before* Session #13 and is unchanged by it. This reconstruction documents
`buildPrescription` as **implemented and tested-per-narrative, but not integrated** — the
opposite of what three other documents assert. This is exactly the failure pattern
`SESSION_HISTORY.md` itself names elsewhere (the Session #13 correction regarding Journal
Entry's domain-model status): a claim, once written, repeated forward across documents without
being re-checked against the repository. **Update:** this discrepancy has since been
investigated and its root cause confirmed — see `engineering/incidents/EI-001 Prescription and
Case History Integration Loss.md`. It was a genuine regression (commit `40e0ad0`), not a
documentation error made from the start; the narrative below is preserved as originally
reconstructed.

---

## Context

`ADR-004 Prescription Lifecycle.md` (Session #12) found that "Prescribe" — the Product
Vision's third pillar — had no dedicated domain module: a recommendation string lived inside
`diagnosticEngine.js`'s `deriveAction()`, and position-sizing math lived in the same file,
consumed only by `PrescriptionPanel.jsx`. `ADR-004` concluded this recommendation text
conceptually belonged to a Prescription concept, not to Diagnose, but did not build one.

Per `SESSION_HISTORY.md`'s Session #13 narrative, work resumed to validate a narrower,
specific claim carried over from Session #12 — "the Suggested Action isn't preserved in the
Journal" — and found it partially inaccurate: `diagnosis.action` was in fact written into
every Journal entry already. The real, validated gaps were narrower: the action was never
surfaced in the Journal UI, it was free prose rather than a structured category, and
`deriveAction()` had no risk-override path — a high-confidence setup returned the same
recommendation regardless of `riskLevel`.

Per that same narrative, resolving those three gaps grew, through design discussion, into
recognizing Prescription as a first-class domain concept distinct from Recommendation:
Recommendation answers "whether to act"; Prescription answers "how to act." A six-stage
clinical pipeline is described as having emerged from this discussion: Symptoms → Diagnosis
→ Prescription → Trader Decision → Outcome → Evidence.

## Decision (as currently implemented)

**As documented by the narrative sources (`SESSION_HISTORY.md`, `ROADMAP.md`,
`CURRENT_STATE.md`):** Prescription v1 is a pure function, `buildPrescription(diagnosis)` in
`src/lib/prescription.js`, producing a frozen snapshot:

```javascript
buildPrescription(diagnosis)
// -> { recommendation, riskFlag, reasoning, displayText, color }
```

- `recommendation` — one of `ENTER` / `WAIT_FOR_CONFIRMATION` / `DO_NOT_ENTER`, derived
  directly from `diagnosis.bias` and `diagnosis.confidence` (never by parsing
  `deriveAction()`'s returned sentence — the module's own header comment states this
  explicitly, to avoid a second, hidden source of truth for the same decision).
- `riskFlag` — a frozen boolean snapshot of `diagnosis.riskLevel === "High"` (`ADR-003`). A
  modifier only: an elevated `riskFlag` never changes `recommendation` itself.
- `reasoning` — the active confluence labels, duplicated from live display data for the same
  reason `riskFlag` duplicates `riskLevel`: one copy serves live display, the other is frozen
  into this snapshot.
- `displayText` — `diagnosis.action`, i.e. `deriveAction()`'s existing sentence, carried
  through unchanged rather than replaced.
- `color` — a CSS class (`rx-enter` / `rx-wait` / `rx-avoid`) keyed off `recommendation`, not
  off market direction; `SESSION_HISTORY.md` names the Bearish-but-`rx-enter` case as the
  specific test that confirmed this independence.

**Verified directly against the current source, for this reconstruction:** the function above
is real and matches this description exactly (`src/lib/prescription.js`). What is not
supported by the current source is that it is *used*. It has zero importers in `src/`. Neither
`App.jsx` nor `JournalPanel.jsx` nor `useJournal.js` references `buildPrescription`,
`prescription`, or any of its five output fields. No test file for it exists anywhere in the
repository (no `.test.js` files exist in this repository at all), so the narrative's "verified
via 13 direct assertions" is not independently confirmable from the repository as it currently
stands.

**Entry/Stop/Target**, per the narrative sources, were deliberately *not* nested inside this
object for this increment — they remain top-level Journal Entry fields, since real consumers
(`checkOutcome.js`, `JournalPanel.jsx`) already read them there, and migrating them was named
as a separately scoped future increment rather than an oversight. The module's own header
comment confirms this boundary explicitly. **Note:** `CURRENT_STATE.md`'s own "Representation"
code sample for this capability shows `entry, stop, target` as part of the returned shape —
that sample does not match either the module's stated design or its actual return statement,
which is a second, smaller documentation/implementation mismatch surfaced during this
reconstruction.

**Position Size and Risk:Reward** (`calcPositionSize`, `calcRR`) remain outside Prescription
entirely, per all four narrative sources — reasoned as Derived Metrics, computed live from
trader-supplied capital inputs that cannot be recovered from a frozen Prescription snapshot,
and therefore structurally the wrong shape to freeze. This part of the design is confirmed
directly: `calcRR` is a pure function of `entry`/`stop`/`target` alone
(`diagnosticEngine.js`), unchanged from `ADR-004`'s description, and `PrescriptionPanel.jsx`
(also unchanged) remains the sole consumer of both.

## Responsibilities

**Owns (as designed and implemented in `src/lib/prescription.js`, currently unreachable from
the running application):**
- Deriving `recommendation` from `diagnosis.bias`/`diagnosis.confidence`.
- Freezing a risk modifier (`riskFlag`), reasoning labels, display text, and a
  recommendation-keyed color class into one immutable-in-spirit snapshot.

**Explicitly does NOT own, by design (per the narrative sources and the module's own header
comment):**
- Position Size or Risk:Reward — remains `PrescriptionPanel.jsx` + `calcPositionSize`/`calcRR`
  in `diagnosticEngine.js`, unchanged from `ADR-004`.
- Entry/Stop/Target — remain top-level Journal Entry fields for this increment, by stated
  deliberate choice, not migrated here.
- Any lifecycle state (`continue` / `scale` / `wait` / `close` / `reassess`) or
  position/broker tracking — that remains `ADR-004`'s still-unbuilt "Prescription Lifecycle,"
  unaffected by this ADR.
- Case state or Opportunity Identity — `SESSION_HISTORY.md` states Phase 1 Validation tested
  and disproved a dependency on either; `buildPrescription`'s actual signature,
  `(diagnosis) => {...}`, is consistent with that claim — it takes no Identity- or
  Case-related argument.

## Current / Future Consumers

**Current, per the narrative sources (not confirmed by this reconstruction — see the
discrepancy callout above):**
- `App.jsx` and `JournalPanel.jsx` — described as consumers integrated in Session #13.

**Current, actually confirmed by this reconstruction:**
- None. `buildPrescription` has no importers anywhere in `src/`.
- `PrescriptionPanel.jsx` continues to consume only `calcPositionSize`/`calcRR`, exactly as
  `ADR-004` described before this capability existed — it does not consume
  `buildPrescription`'s output.
- `DiagnosisReport.jsx` contains one prose reference to "Prescription" (pointing the trader at
  the `PrescriptionPanel` UI for entry/stop/target), not a call into this module.

**Future:**
- Wiring `buildPrescription` into `App.jsx`/`JournalPanel.jsx` so a Prescription is actually
  computed and stored per Journal Entry — this is not a new capability, it is completing the
  integration this ADR's own narrative already claims happened.
- Migrating `entry`/`stop`/`target` into the `prescription` object, named in the narrative as
  a deliberately deferred, separately scoped future increment.
- The broader Prescription Lifecycle (`ADR-004`) — position/broker state, `scale`/`close`/
  `reassess` transitions — remains dependent on this capability existing first, and on Case
  Lifecycle, per `ROADMAP.md`.

## Rationale

Per the narrative sources: **Reality over Theory** and the Roadmap's dependency-validation
discipline (the same pattern `ADR-006` applied to Case History) — Phase 1 Validation tested
the Roadmap's implicit assumption that Prescription would require Case Lifecycle or
Opportunity Identity, and found it did not hold; `buildPrescription` depends only on live
Diagnosis output. The Position Size / Entry-Stop-Target boundary is reasoned the same way
Case History reasoned its own scope boundary: Entry/Stop/Target describe the market
opportunity, Position Size describes the trader's capital, and the same setup logged from a
$500 or a $25,000 account should produce an identical Prescription — a boundary the narrative
states was verified directly (`calcRR` is lossless from `entry`/`stop`/`target` alone;
`calcPositionSize` structurally requires capital inputs Prescription doesn't carry).

The immutability principle — a Prescription must never be recomputed when diagnostic
algorithms evolve, so a future Evidence Engine always evaluates what PipDoctor actually
prescribed at the time — is stated in `SESSION_HISTORY.md` as deliberately extended from the
same principle already established for Opportunity Signature.

**Not independently verifiable by this reconstruction:** whether the "smaller than expected"
implementation effort described in the narrative (no shared helper module needed; the
position-sizing math already had a pre-existing header comment naming it) extended to actually
wiring the new module into the application, since no such wiring exists in the current source.

## Consequences

- **The central claim of "Prescription v1 implemented and integrated" is only half true.**
  Implemented: yes, `src/lib/prescription.js` exists and matches its documented design.
  Integrated: no. A trader using the current application never receives a `buildPrescription`
  output; the Journal continues to store only the pre-existing `diagnosis.action` string, and
  the UI continues to show only the unrelated `PrescriptionPanel` sizing calculator.
  `CURRENT_STATE.md`'s checkmark ("✓ Prescription v1 (integrated)") should not be trusted at
  face value until this is re-verified or corrected.
- `ADR-004`'s own follow-up note — "`ADR-007` introduced Prescription v1... This resolves two
  of this ADR's own Open Questions directly" — is therefore also only partially accurate: the
  *module* resolves those questions in design, but since nothing calls it, the Journal still
  does not actually record a structured recommendation category or risk-override outcome for
  any real trader session today.
- The six-stage clinical pipeline (Symptoms → Diagnosis → Prescription → Trader Decision →
  Outcome → Evidence) described in `SESSION_HISTORY.md` currently has a gap at its third
  stage in practice, not just at "Trader Decision" (which was always deliberately reserved,
  unwired).
- `CURRENT_STATE.md`'s "Representation" code sample for this capability (showing `entry`,
  `stop`, `target` as part of `buildPrescription`'s return value) does not match the actual
  function signature and should be corrected independently of the integration gap above.
- No committed test file exists for `buildPrescription`'s described 13 assertions, so
  regression protection for this module, if it is wired in later, currently does not exist in
  the repository.

## Alternatives Considered

Per the narrative sources: a shared, dedicated Prescription helper module was considered
unnecessary once Phase 2 Implementation Planning found the position-sizing math already had a
usable comment identifying its purpose — this is described as a discovery that shrank the
planned scope, not a rejected alternative design. No other alternative structuring of
Prescription is recorded in the four narrative sources.

## Open Questions / Future Considerations

1. **Was `buildPrescription` ever actually wired into `App.jsx`/`JournalPanel.jsx`, and the
   integration was lost — the same way this ADR file itself was lost — or was "integrated"
   written before the wiring was actually done and never corrected?** **Resolved by
   investigation, see `engineering/incidents/EI-001 Prescription and Case History Integration
   Loss.md`:** it was genuinely wired in by commit `4179663`, then silently removed three days
   later by commit `40e0ad0` as an undocumented side effect of an unrelated refactor (the Pair
   Catalog fix). Case History (`ADR-006`) was lost in the same commit, the same way. Whether
   this ADR file's own disappearance is related to that same event or a separate failure
   remains unresolved — see EI-001's own Open Questions.
2. Should `CURRENT_STATE.md`'s Representation sample be corrected to drop `entry`/`stop`/
   `target`, matching the actual (and, per the narrative, deliberately scoped) return shape?
3. Once wired in, should the Journal store the full `buildPrescription` snapshot going
   forward, or backfill is explicitly out of scope (consistent with Prescription being a
   frozen-at-logging-time concept — a past Journal Entry logged before wiring existed has no
   Prescription to retroactively construct without also retroactively fabricating a diagnosis
   that was never actually shown to the trader at that moment)? Not decided.
4. Same open question `ADR-004` already carries forward unresolved: what "scale," "close," or
   "reassess" mean without any broker integration — this ADR does not change that, since
   Prescription Lifecycle remains out of scope here.
