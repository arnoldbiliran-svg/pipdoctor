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

High level roadmap (corrected — see `ROADMAP.md` for the full explanation of why the dependency
structure changed from a linear chain to a branch):

```
Opportunity Identity
        │
        ├──────────────────┐
        ▼                  ▼
Opportunity Signature   Opportunity Lookup v1
        │                (complete, integrated)
        ▼
Opportunity Similarity
   (Planned — no
    validated consumer)
```

Identity, Signature, and Lookup are complete. Lookup is also the first capability since Identity to reach
application-level integration.

Opportunity Similarity was reviewed in Session #09 and deferred pending a validated consumer. Session #10
confirmed Lookup did not create that consumer — exact matching was sufficient.

The next candidate capability is not yet declared. It is subject to its own Phase 0 Capability Review.

---

# Current Repository Status

Completed:

✓ Opportunity Identity (integrated)

✓ Opportunity Signature (not yet integrated)

✓ Opportunity Lookup v1 (integrated)

✓ EOS v1.0

✓ CHANGELOG established

✓ Engineering bootstrap documentation

Maintenance (not a capability — no Roadmap or Domain Model entry):

• Outcome record consolidation. `useJournal.js` and `backtest.js` had independently duplicated the same
  win/loss/decisive computation; both now share `src/analysis/outcomeRecord.js`. Behavior unchanged. See
  `CHANGELOG.md` ("Maintenance — Outcome Record Consolidation") for the full record.

Pending:

• Opportunity Similarity (deferred Session #09 — awaiting validated consumer)

• Case Engine

• Case Lifecycle

• Prescription workflow expansion

• Clinical analytics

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

**#11**

Status:

**Complete — No Capability Selected.** A full Phase 0 Capability Review was conducted directly against
the repository, re-examining every Planned capability plus previously unreviewed modules (`newsRisk.js`,
`checkOutcome.js`, `useLiveMarketData.js`) for evidence of an unmet need. None was found. This is recorded
as a valid, deliberate EOS outcome, not a skipped or incomplete session. See `SESSION_HISTORY.md` for the
full review.

One non-capability finding was noted for future reference, not acted on: Opportunity Lookup's result is
currently surfaced only on the Diagnose tab, not within the Journal itself. This is a potential second
consumer of an existing capability, not evidence for a new one.

Architecture Status:

Stable — unchanged since Session #10, by deliberate decision.

Known Technical Debt:

**No intentional technical debt introduced by the completed sessions.** One latent defect was found and
corrected during Session #09: Opportunity Signature's `bias` field was not canonicalized to uppercase.
It had no consumer at the time it was introduced, so it caused no observed incorrect behavior. It was
identified while validating Opportunity Similarity, and corrected on its own merit — it fulfills
Signature's pre-existing documented contract regardless of whether Similarity proceeds. This is recorded
here rather than silently fixed, per Documentation Must Earn Its Existence.

One documentation defect was found and corrected during Session #10: `ROADMAP.md` and `DOMAIN_MODEL.md`
depicted a strictly linear capability dependency chain that did not match what was actually validated.
Both were corrected to reflect the real, branching dependency graph.

Separately (not a Session, not technical debt): a duplicated business rule was found and consolidated as
a maintenance task between Sessions #10 and #11 — see `CHANGELOG.md`, "Maintenance — Outcome Record
Consolidation."

---

# Next Expected Session

No session is scheduled. Engineering Session #11 concluded that nothing in the repository currently
justifies further implementation, and active development is intentionally paused as a result.

The next session should begin only when one of the following occurs — not on a schedule, and not because
a Planned capability is next in the Roadmap's list:

1. A genuine trading workflow exposes a new unmet need.
2. Real usage of PipDoctor reveals friction or missing behavior.
3. A refinement of the Product Vision introduces a capability not yet represented in the domain.

When one of those occurs, begin with EOS Phase 0 — Capability Review, conducted directly against the
repository as it exists at that time, the same discipline applied in Session #11. No candidate should be
pre-declared, including Opportunity Similarity, Case Engine, Case Lifecycle, and Prescription Engine —
each remains Planned, not queued.
