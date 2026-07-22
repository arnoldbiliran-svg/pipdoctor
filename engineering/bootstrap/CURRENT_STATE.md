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

High level roadmap (corrected twice now — see `ROADMAP.md` for the full explanation of each correction):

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
```

Identity, Signature, Lookup, and Case History v1 are complete. Lookup and Case History are both
integrated at the application level.

Opportunity Similarity was reviewed in Session #09 and deferred pending a validated consumer. Session #10
confirmed Lookup did not create that consumer. Session #12 confirmed Case History v1 did not need it
either — only the broader, not-yet-built Case Engine capability (cross-Identity continuity) may still
depend on it.

The next candidate capability is not yet declared. It is subject to its own Phase 0 Capability Review.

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

✓ Architecture Decision Records (`ADR-001`–`ADR-006`, `engineering/architecture/`)

✓ Engineering Standards (`CODING_STANDARD.md`, `DOCUMENTATION_STANDARD.md`, `GIT_STANDARD.md`,
  `UI_GUIDELINES.md`, `engineering/standards/`)

Maintenance (not a capability — no Roadmap or Domain Model entry):

• Outcome record consolidation. `useJournal.js` and `backtest.js` had independently duplicated the same
  win/loss/decisive computation; both now share `src/analysis/outcomeRecord.js`. Behavior unchanged. See
  `CHANGELOG.md` ("Maintenance — Outcome Record Consolidation") for the full record.

Still empty, not yet reconstructed (out of scope for Session #12, flagged for a future pass):

• `engineering/architecture/COMPONENTS.md`, `DATA_FLOW.md`, `DOMAIN_MODEL.md`

• `engineering/releases/DEPLOYMENT.md`, `RELEASE_PROCESS.md`, `VERSIONING.md`

Pending:

• Opportunity Similarity (deferred Session #09 — awaiting validated consumer)

• Case Engine (broader capability — cross-Identity continuity)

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

**#12**

Status:

**Complete — Case History v1 implemented and integrated.** Session #12 began with a full-vision Capability
Review (Product Vision / North Star against implementation), reconstructed `ADR-001`–`ADR-005` and all
four Engineering Standards documents (all found empty), then ran EOS Phase 1 Validation and Phase 2
Implementation Planning for a Case capability before implementing Case History v1. See `SESSION_HISTORY.md`
for the full review.

One prior non-capability finding from Session #11 (Opportunity Lookup's indicator surfaced only on the
Diagnose tab, not the Journal) remains unacted on — Case History v1's integration followed the same
pattern (Diagnose tab only) for the same reason: no validated need yet for a second surface.

Architecture Status:

Changed for the first time since Session #10: **Case History v1** (`src/lib/caseHistory.js`) added,
integrated into `App.jsx` and `DiagnosisReport.jsx`. `ADR-006 Case History.md` records the full decision.

Known Technical Debt:

**No new technical debt introduced by Session #12.** One documentation defect was found and corrected:
`ROADMAP.md` stated Case Engine depended on Opportunity Identity, Signature, and Similarity before any
implementation existed to test that claim against. EOS Phase 1 Validation tested it directly and found
Case History v1 needs only Identity and the Journal. `ROADMAP.md` and this document were corrected
accordingly — the broader Case Engine capability (cross-Identity continuity) may still depend on
Similarity; that part of the original claim was not disproven, only correctly scoped to a capability not
yet built.

Two prior known items remain as previously recorded: the Session #09 Signature `bias` canonicalization
fix, and the Session #10 linear-to-branching dependency-graph correction (see prior session history for
detail, not repeated here).

Separately (not a Session, not technical debt): a duplicated business rule was consolidated as a
maintenance task between Sessions #10 and #11 — see `CHANGELOG.md`, "Maintenance — Outcome Record
Consolidation."

---

# Next Expected Session

No session is scheduled. Session #12 completed Case History v1 and its documentation; active development
is intentionally paused again until a genuine need drives the next capability.

The next session should begin only when one of the following occurs — not on a schedule, and not because
a Planned capability is next in the Roadmap's list:

1. A genuine trading workflow exposes a new unmet need.
2. Real usage of PipDoctor reveals friction or missing behavior.
3. A refinement of the Product Vision introduces a capability not yet represented in the domain.

When one of those occurs, begin with EOS Phase 0 — Capability Review, conducted directly against the
repository as it exists at that time, the same discipline applied in Sessions #11 and #12. No candidate
should be pre-declared, including Opportunity Similarity, the broader Case Engine (cross-Identity
continuity), Case Lifecycle, and Prescription Engine — each remains Planned, not queued. Note also the
still-empty `engineering/architecture/{COMPONENTS,DATA_FLOW,DOMAIN_MODEL}.md` and
`engineering/releases/*.md` — reconstructing these is a legitimate, low-risk candidate for a future
documentation-only session, independent of the next capability decision.
