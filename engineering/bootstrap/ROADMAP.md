# PipDoctor Engineering Roadmap

> **Engineering Roadmap**
>
> This document describes the planned evolution of PipDoctor's domain model and engineering architecture.
>
> It is **not** a feature backlog. Instead, it captures the sequence of validated capabilities that gradually transform PipDoctor into a clinically inspired trading decision-support platform.
>
> Capabilities appear here only after they have been identified as meaningful architectural steps.

---

# Engineering Philosophy

PipDoctor evolves through **small, validated capabilities**.

Every capability should:

- solve one primary problem,
- introduce one clear responsibility,
- preserve existing behavior unless intentionally changed,
- provide a foundation for future capabilities.

Progress is measured by architectural maturity rather than by feature count.

---

# Capability Progression

The roadmap originally depicted a single linear chain, implying each capability depended on the one
immediately before it. Engineering Session #10 tested that assumption directly: Opportunity Lookup v1
was built and validated using only Opportunity Identity, with no dependency on Opportunity Signature or
Opportunity Similarity at all.

The dependency graph is corrected below to reflect what has actually been validated, rather than the
order capabilities happened to be listed in:

```text
Opportunity
        │
        ▼
Opportunity Identity
        │
        ├─────────────────────┬─────────────────────┐
        ▼                     ▼                     │
Opportunity Signature    Opportunity Lookup v1       │
        │                     │                      │
        ▼                     ▼                      ▼
Opportunity Similarity   Case History v1  ◄──── (Journal)
   (Planned — no              │
    validated consumer)       ▼
                         Case Lifecycle /
                         cross-Identity continuity
                         (Planned — depends on
                          Opportunity Similarity)
                                │
                                ▼
                          Prescription Lifecycle
                          (Planned — position/broker
                           state, scale/close/reassess)
                                │
                                ▼
                          Clinical Analytics

Diagnosis (pre-existing, not itself tracked as a capability above)
        │
        ▼
Prescription v1  ◄──── (Journal)
(implemented — depends only on Diagnosis output;
 NOT on Identity, Case History, or Case Lifecycle)
```

**Correction (Session #13):** the diagram above previously showed a single linear chain ending in
"Prescription Engine," implying it depended on Case Lifecycle. EOS Phase 1 Validation for Prescription
tested that assumption the same way Case History's own validation tested its assumed dependency on
Opportunity Similarity, and found it did not hold: **Prescription v1** needs only the live Diagnosis
output (`bias`, `confidence`, `riskLevel`, active confluences) — nothing from the Identity/Case branch at
all. It is shown here as a separate root, not nested under Case Lifecycle, because that's what was actually
validated. The broader **Prescription Lifecycle** (position/broker state, `continue`/`scale`/`wait`/
`close`/`reassess`) remains Planned and may still depend on Case Lifecycle existing first — that part of
the original claim was not disproven, only correctly rescoped to a capability that hasn't been built. See
`ADR-007 (The Prescription Domain)` for the full record.

**Correction (Session #16):** the diagram above shows `Clinical Analytics` hanging beneath
`Prescription Lifecycle`, implying a dependency between them. That was never validated and, per
`ADR-008 (Evidence and Clinical Analytics)`, is not the actual dependency: Clinical Analytics
depends on **Evidence** (itself dependent on Prescription v1, Confluence basis, and Outcome —
see the Evidence entry below), not on Prescription Lifecycle. The two Planned capabilities sit
on separate branches from Prescription v1, not one beneath the other.

**Further correction (Session #21):** the Session #16 correction above itself said Evidence
depends on "Prescription v1, Confluence basis, and Outcome." Once Evidence Snapshot was actually
implemented (`ADR-011`), it turned out not to depend on Prescription at all — it reads only from
`pair` and Diagnosis's own inputs. Evidence Snapshot is implemented and shipped; the Prescription
dependency was never real, just assumed. Recorded here rather than silently corrected in place,
per this document's own established practice.

**Correction (Engineering Session #12):** the Roadmap previously depicted Case Engine as depending on
Opportunity Identity, Opportunity Signature, and Opportunity Similarity before any implementation could
begin. EOS Phase 1 Validation tested that assumption directly, the same way Session #10 tested Lookup's
assumed dependencies, and found it did not hold for a first increment. **Case History v1** — a read-time
summary of a Journal's entries sharing one Opportunity Identity, with a derived `status` and `trend` —
requires only Opportunity Identity and the existing Journal. It needs neither Opportunity Signature nor
Opportunity Similarity. See `ADR-006 Case History.md` for the full validation and design record.

The broader capability once labeled simply "Case Engine" — treating a bias flip as one continuing story
across *different* Opportunity Identities, and a formal Case Lifecycle state machine
(open/improving/deteriorating/resolved/archived) — remains Planned and genuinely may depend on Opportunity
Similarity. That dependency was not disproven, only deferred: it applies to a capability not yet built,
not to the one that was.

---

# Completed Capabilities

## Opportunity Identity v1

**Status**

✅ Complete

**Purpose**

Provide a stable identifier for a trading opportunity.

Question answered:

> What opportunity is this?

Example:

```text
EURUSD:BULLISH
```

---

## Opportunity Signature v1

**Status**

✅ Complete

**Purpose**

Provide a deterministic representation of the current diagnostic state.

Question answered:

> What does this opportunity currently look like?

Example:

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

Current integration status:

Not yet integrated. The capability exists as a standalone domain concept awaiting its first legitimate
consumer.

---

## Opportunity Lookup v1

**Status**

✅ Complete

**Purpose**

Retrieve the Journal history associated with an Opportunity Identity.

Question answered:

> What Journal history is associated with this Opportunity Identity?

`exists` and `count`, both used today, are specific questions answered by that same retrieved history —
not separate responsibilities. See `DOMAIN_MODEL.md` for the full reasoning, refined after implementation
during Engineering Session #10's post-closeout review.

Deliberately excluded from this scope, per Engineering Session #10's Capability Review:

- Opportunity Similarity (graded or fuzzy matching)
- Case matching
- Opportunity evolution over time

Current integration status:

Integrated. Surfaces as a passive, non-blocking indicator in `DiagnosisReport` — it informs the trader
that the current setup has prior journal history, without disabling or altering the logging action.

---

# Next Candidate Capability

None. See Planned Capabilities below — the next candidate is subject to a fresh Phase 0 Capability
Review rather than pre-declared, following the same discipline applied when Opportunity Similarity was
deferred.

---

# Planned Capabilities

## Opportunity Similarity

**Status**

⏳ Planned

Purpose:

Compare two Opportunity Signatures and determine how closely they resemble one another.

**Status note (Engineering Session #09):** this capability was reviewed and intentionally deferred.
No existing application capability yet asks the question Similarity would answer, and its own
responsibility was found to be underspecified — exact-match equality, graded resemblance, and
classification-into-bands are distinct contracts, and choosing between them without a concrete consumer
would be speculative. See `SESSION_HISTORY.md` for the full review.

**Status note (Engineering Session #10):** Opportunity Lookup v1 was implemented scoped to exact
Identity matching only, and exact matching fully satisfied its capability question. Lookup did **not**
surface a need for graded comparison. Opportunity Similarity therefore remains Planned, still without a
validated consumer.

---

## Case History v1 — Implemented (Session #12)

Purpose:

Answer, for a single Opportunity Identity, how its Journal history has unfolded — a
read-time summary, not a new persisted entity.

Responsibilities:

- Deriving a chronological event list, a simple `status` (`new` / `tracking` / `resolved`),
  and a `trend` (comparing the latest observation to the immediately previous one) from
  entries already in the Journal.

Depends upon:

- Opportunity Identity
- The existing Journal (via `getTrustedHistory` and `findOpportunityMatches`)

Does NOT depend upon Opportunity Signature or Opportunity Similarity — this was an assumed
dependency in an earlier version of this Roadmap, tested and found unnecessary for this
scope during EOS Phase 1 Validation. See `ADR-006 Case History.md`.

Implementation: `src/lib/caseHistory.js`.

---

## Case Engine (broader capability) — Planned

Purpose:

Extend Case History so a Case can span *different* Opportunity Identities (e.g., a
temporary bias flip treated as one continuing story) rather than only exact-Identity
matches, and introduce genuine case-opening/closing semantics rather than a purely derived
view.

Responsibilities include:

- associating opportunities across Identity boundaries,
- maintaining continuity when the underlying diagnosis changes direction.

This broader capability depends upon:

- Case History v1 (implemented)
- Opportunity Similarity (still Planned, still without a validated consumer — see below)

No candidate implementation should be pre-declared for this capability until a real,
validated need for cross-Identity continuity is identified, following the same discipline
already applied to Opportunity Similarity.

---

## Case Lifecycle

Purpose:

Manage the evolution of a case.

Examples include:

- open
- improving
- deteriorating
- resolved
- archived

Lifecycle decisions should remain separate from diagnostic logic.

**Note (Session #12):** Case History v1's `status` field (`new` / `tracking` / `resolved`)
is a lighter, unrelated v1 label, not an early version of this five-state lifecycle. This
capability should be designed on its own terms when a validated need for it exists, not by
extending v1's status field in place.

---

## Prescription v1 — Implemented (Session #13)

Purpose:

Answer, for a logged Opportunity, "what did PipDoctor actually recommend at that moment" —
a frozen, immutable clinical record, not a live view.

Responsibilities:

- `recommendation` (`ENTER` / `WAIT_FOR_CONFIRMATION` / `DO_NOT_ENTER`), `riskFlag`,
  `reasoning`, `displayText`, `color`, plus `entry`/`stop`/`target` — the complete treatment
  plan PipDoctor prescribed, frozen at logging time.

Depends upon:

- Diagnosis output only (`bias`, `confidence`, `riskLevel`, active confluences) — nothing
  from Opportunity Identity, Case History, or Case Lifecycle.

Explicitly does NOT own:

- Position Size or Risk:Reward — Derived Metrics, computed live, never frozen (see
  `ADR-007`).
- Any lifecycle state or position/broker tracking — see Prescription Lifecycle, below.

Implementation: `src/lib/prescription.js`.

---

## Prescription Lifecycle (broader capability) — Planned

Purpose:

Transform a Prescription into an evolving position — tracking it over time rather than only
at the moment it was logged.

Examples:

- continue monitoring,
- scale position,
- wait,
- close,
- reassess.

This broader capability depends upon:

- Prescription v1 (implemented)
- Possibly Case Lifecycle, since a real position lifecycle likely needs case-level context
  to know when a transition is warranted — this dependency has not been validated and should
  not be assumed true until a real implementation attempt tests it, the same discipline
  already applied to every other Planned capability on this Roadmap.

No candidate implementation should be pre-declared for this capability until a genuine,
validated need for position/broker tracking is identified. See `ADR-004 (Prescription
Lifecycle)` for the full architectural record — it continues to describe this capability
accurately; it was Prescription v1 that needed its own, separate ADR (`ADR-007`).

---

## Diagnosis Explainability v1 — Implemented (Session #19)

Purpose:

Let a trader see *why* a Diagnosis reached its confidence score — which confluences
contributed and which were evaluated but didn't — instead of only a prose summary sentence.

Question answered:

> **"Which signals actually went into this number?"**

Closes `ADR-003`'s own Open Question #2, open since that ADR was written: *"Should the UI
expose the existing per-confluence point breakdown... rather than only a summarized
sentence?"*

Depends upon: nothing new. `diagnose(pair)` already computed and returned everything this
capability needed (`active`, and `pair.confluences` for the inactive set) — this capability's
entire scope was a rendering change to the already-existing `ConfluencePanel.jsx`, not new
domain modeling. See `ADR-010 (Diagnosis Explainability Surface)` for the full record,
including the Phase 0 finding that the panel already existed and only needed restructuring
into two labeled groups rather than being built from scratch.

No changes to `diagnosticEngine.js`, scoring, weights, or confidence calculation — this
capability is presentation-only by design, per explicit constraint.

---

## Evidence Snapshot v1 — Implemented (Session #21)

> **Naming/scope note (Sessions #16, #21):** originally recorded here as bare "Evidence" —
> resolved against "Clinical Analytics" as two layers, not competing names, in Session #16 (see
> `ADR-008`). Session #21's architecture review then refined "Evidence" itself to be narrower
> than `ADR-008`'s original description: Evidence Snapshot covers only what the diagnostic
> process observed/computed, not Diagnosis's conclusions, Prescription, Trader Decision, or
> Outcome — see `ADR-011` for the full rationale and `DOMAIN_MODEL.md`'s Evidence Snapshot entry.

Purpose:

Preserve, per historical case, everything PipDoctor's diagnostic process actually observed and
computed at the moment a Diagnosis was produced — the full confluence list (active and
inactive), their basis, risk-input basis, and a fired pattern's descriptor — independently of
which producer requested the Diagnosis.

Question answered:

> **"What exactly did PipDoctor see when it made this diagnosis?"**

Explicitly does NOT depend on `EI-001` — unlike the original "Evidence" entry this replaces,
which depended on Prescription (blocked by `EI-001`). Evidence Snapshot only reads from `pair`
and Diagnosis's inputs, neither of which route through Prescription.

Implementation: `buildEvidenceSnapshot(pair)` (`src/lib/evidenceSnapshot.js`), a pure,
allow-listed builder mirroring `opportunitySignature.js`. Journal Entry is its first consumer,
embedding one snapshot per entry at logging time. Producer-independence (the same builder usable
by the Backtester later, unmodified) verified before this was considered implemented — see
`SESSION_HISTORY.md` Session #21. **Refined Session #22:** `basis.indicatorsComputed` added to
disambiguate `macdCross`/`rsiDivergence`/`engulfDirection`'s `null` — a single, shared
producer-level fact (all three fields are set together or not at all, never independently), not
three separate evaluation states. See `ADR-011`'s Schema Evolution section.

Deliberately not built as part of this increment: Prescription/Trader Decision/Lessons fields
(out of scope, not blocked — see above), raw pattern swing-point geometry, multiple simultaneous
pattern detection, any candlestick pattern beyond the six already implemented, Backtester
persistence wiring, and — most importantly — any probability, calibration, or Clinical Analytics
computation. See `ADR-011`'s "What This ADR Does NOT Implement."

---

## Clinical Analytics — Planned

Purpose:

Provide insights into historical decision quality, computed as an aggregate over many Evidence
records rather than over raw Journal or Backtest output directly.

Question answered:

> **"What have we learned, across many cases, from the Evidence we've recorded?"**

Possible capabilities include:

- diagnostic accuracy
- setup frequency
- confidence distribution (calibration — does an 80% confidence signal actually win ~80% of
  the time?)
- individual confluence performance
- confluence combination performance
- prescription outcomes
- recurring market patterns

Clinical Analytics should be built upon Evidence records — a validated domain concept — rather
than directly upon raw Journal or Backtest entries.

---

# Engineering Principles for Roadmap Evolution

Capabilities are added only after satisfying EOS Phase 0.

Every proposed capability should answer:

- Does it support the Product Vision?
- Does it strengthen the domain model?
- Does it depend on validated concepts?
- Does it introduce unnecessary complexity?
- What primary assumption are we validating?

Capabilities that fail these questions should not enter implementation.

---

# Roadmap Maintenance

This roadmap is intentionally conservative.

It should evolve slowly.

Items should move through the following lifecycle:

```text
Candidate
        ↓
Validated
        ↓
Planned
        ↓
In Progress
        ↓
Complete
```

This reflects the engineering philosophy that ideas earn implementation through validation rather than enthusiasm.

---

# Long-Term Vision

The roadmap ultimately leads toward a platform capable of reasoning about trading opportunities in a manner inspired by clinical decision support.

As the platform matures, engineering should become increasingly focused on refining the domain model rather than expanding application complexity.

Every completed capability should make future engineering simpler, more predictable, and more explainable.

---

# Final Note

This roadmap is intentionally flexible.

The sequence of capabilities may evolve as new insights emerge through engineering sessions.

However, the guiding principle remains constant:

> **Validate first. Implement second. Integrate when value is immediate.**

The roadmap exists to preserve that discipline while allowing PipDoctor to evolve one carefully justified capability at a time.