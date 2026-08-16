# PipDoctor Domain Model

> **Authoritative Domain Reference**
>
> This document defines the core domain concepts of PipDoctor.
>
> It is intentionally independent of implementation details, frameworks, and user interface concerns.
>
> The purpose of this document is to establish a shared language for both human engineers and AI collaborators.
>
> Code should evolve to reflect the domain—not the other way around.

---

# Domain Philosophy

PipDoctor is designed as a **clinical decision-support platform for traders**.

Its architecture models the diagnostic reasoning of a clinician rather than the workflow of a traditional trading journal.

Every domain concept should answer a single, well-defined question.

Whenever possible:

- concepts should be explicit,
- responsibilities should be singular,
- representations should be canonical,
- integration should occur only when justified by a real consumer.

---

# Domain Relationships

The current domain model evolves in layers. Engineering Session #10 validated that Opportunity Lookup
depends only on Opportunity Identity — not on Opportunity Signature — so it branches independently below.

```text
Market Data
      │
      ▼
Confluences
      │
      ▼
Diagnosis
      │
      ├──────────────────┐
      ▼                  ▼
Opportunity Identity  Opportunity Identity
      │                  │
      ▼                  ▼
Opportunity Lookup v1   Opportunity Signature
   (complete)                  │
                                ▼
                    Future Opportunity Similarity
                       (Planned — no validated
                            consumer yet)
```

Opportunity Lookup v1 has no validated downstream consumer yet. Future Case Engine, Case Lifecycle,
Prescription Engine, and Clinical Analytics may eventually depend on Lookup, Similarity, both, or neither
— that will be determined by their own Phase 0 reviews, not assumed here.

Each layer builds upon validated concepts introduced by earlier engineering sessions.

---

# Core Domain Concepts

## Opportunity

### Definition

A market setup currently under clinical evaluation.

An Opportunity is **not**:

- a trade,
- an order,
- a position,
- or a completed journal entry.

It represents the current market condition being assessed by PipDoctor.

### Responsibility

Answer:

> "What market setup is currently being evaluated?"

---

## Opportunity Identity

### Definition

A stable identifier for an Opportunity.

### Responsibility

Answer:

> **"What opportunity is this?"**

### Canonical Representation

```text
PAIR:BIAS
```

Examples:

```text
EURUSD:BULLISH
GBPUSD:BEARISH
USDJPY:NEUTRAL
```

### Characteristics

- Stable
- Canonical
- Immutable
- Independent of presentation

### Domain Principle

Identifiers identify.

They do not describe.

---

## Opportunity Signature

### Definition

A deterministic snapshot of PipDoctor's current clinical assessment.

### Responsibility

Answer:

> **"What does this opportunity currently look like?"**

### Representation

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

### Characteristics

- Deterministic
- Immutable
- Canonical
- Independent of persistence
- Independent of UI

> **Note (validated Engineering Session #09):** the reference implementation initially trimmed but did not
> uppercase `bias`, so signatures built from lowercase or mixed-case bias values (e.g. the Diagnosis engine's
> `"Bullish"`) did not match this document's canonical representation. This was corrected as a prerequisite
> refinement for Opportunity Similarity, which depends on bias being canonical to compare correctly.

### Domain Principle

Signatures describe.

They do not identify.

---

## Diagnosis

### Definition

PipDoctor's clinical interpretation of current market evidence.

### Inputs

- Pair
- Market Data
- Confluences

### Outputs

- Bias
- Confidence
- Risk Level
- Active Confluences
- Diagnostic Explanation

### Responsibility

Answer:

> "How does PipDoctor currently interpret this market?"

---

## Confluence

### Definition

A single independent piece of market evidence.

Current canonical keys, as defined in the pair data layer:

```text
trend
fib
sd
sr
ema
rsi
macd
volume
pattern
```

> **Note (validated Engineering Session #09):** earlier revisions of this document listed illustrative
> examples (`support`, `resistance`) that did not match the keys actually in use. `sr` (support/resistance)
> and `sd` (supply/demand) are the canonical keys; `support` and `resistance` are not independently used.
> This list is now the authoritative set and should be kept in sync with `src/data/pairs.js` going forward.

> **Correction (Engineering Session #19) — separate from, not part of, `ADR-010`'s decision:** `pattern`
> (the candlestick pattern-detection confluence, added by `ADR-009`'s chart work) was confirmed live in
> `src/data/pairs.js` but missing from the list above — the "should be kept in sync" instruction from the
> Session #09 note wasn't followed when `pattern` was added. Corrected here as its own documentation fix,
> found during `ADR-010`'s Phase 0 review but not a consequence of that ADR's actual decision.

### Characteristics

Each confluence contains:

- stable key
- presentation label
- score contribution
- activation state

Only the **key** represents the domain identity of the evidence.

Labels and point values belong to presentation and scoring.

---

## Opportunity Lookup

### Definition

The capability that retrieves the Journal history associated with an Opportunity Identity.

### Responsibility

Answer:

> **"What Journal history is associated with this Opportunity Identity?"**

This is a deliberately durable framing. The current implementation retrieves that history by exact
Opportunity Identity equality against entries held in `localStorage`. If the Journal's storage mechanism
changes — IndexedDB, a backend service, anything else — Opportunity Lookup's responsibility does not
change. It still retrieves the Journal history associated with an Opportunity Identity; only the
retrieval mechanism underneath it would differ.

`exists` and `count`, both used today, are specific questions answered by that same history. They are
not separate responsibilities.

### Representation

```javascript
findOpportunityMatches(entries, "EURUSD:BULLISH")
// -> [ { id: "...", opportunityId: "EURUSD:BULLISH", ... }, ... ]

hasLoggedOpportunity(entries, "EURUSD:BULLISH")
// -> true | false
```

### Why the contract returns the full match set, not just a boolean

This was validated explicitly (Engineering Session #10, post-implementation review) rather than assumed.
Two things distinguish this from Opportunity Similarity's deferred, multi-contract situation:

1. **One operation, not several.** "Exists," "how many," and "which entries" are not competing domain
   rules — they are projections of a single operation: retrieving the Journal history for an Opportunity
   Identity. `exists` is `history.length > 0`; `count` is `history.length`; both are already implied by
   the history itself. Choosing to expose the full history commits to no additional, unvalidated logic.
2. **Multiplicity is real, not hypothetical.** The Journal does not prevent the same Opportunity Identity
   from being logged more than once — a trader may legitimately encounter the same setup on different
   occasions. A contract that returned a single matching entry would be quietly wrong the moment that
   happens. The complete history is the more faithful representation of the domain, not a speculative
   enrichment of it.

The currently validated application consumer only reads a count derived from this history. Exposing the
full history anyway is not scope creep in the way Similarity's multi-contract design would have been —
it is the same computation, undiminished, available to answer whichever specific question a consumer
actually has.

### Characteristics

- Deterministic
- Pure — exact string matching only, no comparison, no scoring, no fuzziness
- Depends only on Opportunity Identity — does not require Opportunity Signature
- Storage-mechanism-independent as a responsibility, even though today's implementation is a plain array
  filter over `localStorage`-backed entries

### Scope Boundary

Opportunity Lookup intentionally does not compare opportunities that are similar but not identical. That
question belongs to Opportunity Similarity, which remains Planned pending its own validated consumer.

### Domain Principle

Lookup retrieves history.

It does not describe, compare, or classify — and it does not decide what the application should do with
what it retrieves. That is an interaction decision, made separately and after the capability itself is
validated.

---

## Journal Entry

### Definition

A record of a trader's logged response to an Opportunity — what they decided to track, persisted for
future reference.

### Responsibility

Answer:

> **"What did the trader log about this Opportunity, and when?"**

### Representation

```javascript
{
  opportunityId: "EURUSD:BULLISH",
  loggedAt: "2026-01-15T14:32:00.000Z",
  pairId: "eurusd",
  pairName: "EUR/USD",
  bias: "Bullish",
  confidence: 72,
  stars: 4,
  action: "Look for buying opportunities on pullbacks.",
  riskLevel: "Medium",
  activeConfluenceLabels: ["Trend", "RSI"],
  evidenceSnapshot: { /* see ADR-011 / Evidence Snapshot, below */ },
  entry: 1.0850,
  stop: 1.0820,
  target: 1.0910,
  dataMode: "live",
  outcome: "pending",
  closedAt: null
}
```

### Characteristics

- Carries an Opportunity Identity (`opportunityId`), linking it back to the Opportunity it was logged
  against.
- **Immutable after creation, except for outcome fields (`ADR-011`, Session #21).** Prior to `ADR-011`,
  this document stated a Journal Entry "is not itself canonical or immutable the way Identity or
  Signature are" — that was accurate for what existed at the time, and is corrected here rather than
  silently rewritten. As of `ADR-011`, only `outcome`, `closePrice`, and `closedAt` may change after
  creation, and only through the narrow `recordOutcome(id, { outcome, closePrice, closedAt })` API —
  the previous generic `updateEntry(id, patch)` no longer exists. `evidenceSnapshot` specifically is
  deep-frozen at creation (`src/lib/evidenceSnapshot.js`), a genuine language-level guarantee, not just
  a documented convention.
- Persisted (`localStorage` today). Storage mechanism is not part of the responsibility, following the
  same distinction established for Opportunity Lookup.
- Not required to represent only real trading activity. `dataMode` records whether an entry came from
  Demo or Live market data, and both are legitimate, intentional uses of the Journal — see the Product
  Vision's "one data shape, many sources" principle. A Journal Entry is not disqualified from existing by
  being a Demo entry. **Note (`ADR-011`):** Demo-mode entries' `evidenceSnapshot.basis` fields
  (`ema20`/`ema50`/`macdCross`/`rsiDivergence`/`engulfDirection`) are always `null` — Demo pairs
  (`src/data/pairs.js`) never compute these — meaning `null` here means "not provided by this
  producer," never "evaluated and absent." `patternDetected` is a real exception: Demo mode runs
  genuine pattern detection against its own generated candle history, so `patternDetected` is
  populated for Demo entries too, confirmed by real browser verification. See `ADR-011`'s Schema
  Evolution section.

### Derived Rules

#### Trusted History

Not every Journal Entry should be treated as trustworthy input to downstream reasoning. `dataMode`
records where an entry's underlying market data came from; a Journal Entry is part of **trusted history**
only when `dataMode === "live"`.

This is a derived rule of Journal Entry, not a separate domain concept — trusted history has no
independent identity or representation of its own; it is simply the subset of Journal Entries currently
considered trustworthy. Consumers that need to reason correctly across many entries — Opportunity Lookup,
Outcome Records, and future capabilities such as Case Engine or Analytics — depend on this rule (via
`getTrustedHistory()` in `src/analysis/journalTrust.js`) rather than re-deriving their own `dataMode`
check. Two existing consumers (outcome statistics and Opportunity Lookup) independently omitted this
check before the rule was made explicit — direct evidence that leaving it to each consumer to remember
was a real risk, not a hypothetical one.

Today, "trusted" means exactly `dataMode === "live"`. This rule is expected to evolve — for example, if
broker or account verification is later added — without requiring any of its consumers to change.

### Domain Principle

Journal Entries remember.

They do not decide, diagnose, or identify.

---

# Domain Boundaries

The following concepts intentionally remain outside the current domain model.

## Opportunity Similarity

Planned.

Will compare Opportunity Signatures.

Not yet implemented.

> **Note (Engineering Session #09):** this capability entered architectural review during Session #09.
> Review concluded that no existing application capability yet asks the question Similarity would answer,
> and that Similarity's own responsibility is underspecified — it could mean exact-match equality, graded
> resemblance, or classification into bands, and these are distinct contracts. Rather than choose among
> them speculatively, the capability was deferred pending a validated first consumer. See
> `SESSION_HISTORY.md` for the full review.

> **Note (Engineering Session #10):** Opportunity Lookup v1 was implemented and validated using exact
> Identity matching only. Exact matching fully satisfied Lookup's capability question — it did not
> surface a need for graded comparison. Opportunity Similarity remains Planned, still without a
> validated consumer.

---

## Case

Planned.

Will group related Opportunities into a clinical history.

---

## Case Lifecycle

Planned.

Will determine whether a case is:

- Open
- Improving
- Deteriorating
- Resolved
- Archived

---

## Prescription

Planned.

Will translate Diagnosis into structured trading guidance.

> **Update:** implemented as Prescription v1 — see `ADR-007 (The Prescription Domain)`. Left as
> "Planned" here rather than silently promoted, since its integration into the running
> application is not currently intact (`EI-001`); this document should not assert a status the
> code doesn't support.

---

## Evidence Snapshot

**Implemented** (`ADR-011`, Session #21; refined Session #22 — see `indicatorsComputed` below).
Still listed in this Domain Boundaries section rather than physically relocated to Core Domain
Concepts, above — a structural reorganization of this document is a separate, smaller
housekeeping task, not bundled into `ADR-011`'s scope.

The immutable record of everything PipDoctor's diagnostic process actually observed and computed
at the moment a specific Diagnosis was produced — including what did and did not contribute to
that Diagnosis's confidence — captured independently of which producer requested the Diagnosis.

Built by a pure, allow-listed function, `buildEvidenceSnapshot(pair)` (`src/lib/
evidenceSnapshot.js`), with no knowledge of React, Journal, `localStorage`, UI, Case History, or
Backtester persistence — mirroring `opportunitySignature.js`. Deep-frozen at creation.

> **Refinement (`ADR-011`, Session #21) — narrower than `ADR-008`'s original description:**
> `ADR-008` described "Evidence" as one record spanning Diagnosis, Prescription, Confluence basis,
> and Outcome together. `ADR-011`'s architecture review split this: Evidence Snapshot covers only
> what was *observed and computed* — the full confluence list (active and inactive) and their
> basis, plus risk-input basis and a fired pattern's descriptor. Diagnosis's conclusions
> (`bias`/`confidence`/`stars`/`action`/`riskLevel`), Prescription, Trader Decision, and Outcome
> are explicitly **not** part of Evidence Snapshot — they remain separate, already-existing
> Journal Entry fields, per the five-stage boundary: Evidence → Diagnosis → Prescription → Trader
> Decision → Outcome. See `ADR-011` for the full rationale.

Journal Entry is Evidence Snapshot's first consumer (`ADR-011`), embedding one snapshot per entry
at logging time — not its definition. The Backtester is not wired in yet, but
`buildEvidenceSnapshot`'s producer-independence was verified before this was considered
implemented — see `SESSION_HISTORY.md` Session #21 for the check performed.

**`null` semantics:** a `null` value in a Demo-mode entry's `basis`/`patternDetected` fields means
Demo mode never computed that value — not that the condition was evaluated and found absent.
**`basis.indicatorsComputed`** (Session #22) disambiguates this further for `macdCross`/
`rsiDivergence`/`engulfDirection` specifically: these can be `null` either because they were
genuinely evaluated with no qualifying signal (Live/Backtest) or because that producer never
evaluates them at all (Demo) — `indicatorsComputed` (`true`/`false`) tells you which. See
`ADR-011`'s Schema Evolution section for the full rationale.

---

## Clinical Analytics

Planned.

Will evaluate historical diagnostic quality and decision outcomes, computed as an aggregate over
many Evidence records rather than directly over raw Journal or Backtest entries.

> **Naming note (Session #16):** this entry was previously named "Analytics" in this document.
> Renamed to "Clinical Analytics" to match `ROADMAP.md` exactly, and clarified as depending on
> Evidence rather than as a synonym for it. See `ADR-008 (Evidence and Clinical Analytics)`.

---

# Domain Design Principles

The following principles have emerged through engineering sessions and guide future domain evolution.

---

## Single Responsibility

Every domain concept should answer one primary question.

---

## Canonicalize at the Boundary

Domain modules should expose one authoritative representation.

Presentation layers may format that representation for users.

---

## Validate Before Implementing

Architecture should emerge from validation rather than assumptions.

---

## Creation ≠ Integration

Introducing a domain concept does not imply that the application should immediately depend upon it.

Integration requires a legitimate consumer.

---

## Smallest Meaningful Increment

Every capability should introduce the smallest coherent responsibility that provides architectural value.

---

## Reality Over Theory

Design decisions should be informed by the existing architecture rather than speculative future requirements.

---

## Identifiers Are Canonical

Identity answers:

> **Who is this?**

---

## Snapshots Are Descriptive

Signature answers:

> **What does this currently look like?**

---

## Prefer the Simplest Sufficient Concept

When a business question already has a complete, deterministic answer using an existing domain concept,
do not introduce a more elaborate one in anticipation of future need.

> **Articulated in Engineering Session #09**, during review of Opportunity Similarity: "Have I already
> logged this opportunity?" already has a complete, deterministic answer via exact Opportunity Identity
> matching. Opportunity Similarity — a graded, multi-contract comparison — was deferred because no current
> question requires anything beyond exact matching. This principle is being applied to scope Opportunity
> Lookup v1 (Engineering Session #10) to exact-match lookup only.

---

# Current Domain Vocabulary

The following terms are now considered part of PipDoctor's official language.

- Opportunity
- Opportunity Identity
- Opportunity Signature
- Opportunity Lookup
- Journal Entry
- Diagnosis
- Confluence

Future concepts should extend this vocabulary rather than replace it.

---

# Evolution Policy

The Domain Model should evolve slowly.

Changes to this document should represent genuine architectural discoveries rather than implementation details.

Whenever possible:

1. Validate the concept.
2. Introduce the domain.
3. Integrate only when value is immediate.

This principle has guided the development of PipDoctor's domain model and should continue to guide its future evolution.

---

# Final Note

A well-designed domain model allows engineers to discuss the platform using business concepts instead of implementation details.

The purpose of this document is not merely to describe the software as it exists today, but to preserve the language through which PipDoctor will continue to evolve.

As the platform grows, this document should remain the authoritative reference for the meaning and responsibilities of every major domain concept.