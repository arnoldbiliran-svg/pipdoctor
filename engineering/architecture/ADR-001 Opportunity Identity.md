# ADR-001: Opportunity Identity

**Status:** Accepted (Reconstructed) — documents Session #07's existing implementation.
**Reconstruction note:** This file was found empty during Engineering Session #12's Phase 0
Capability Review. It has been reconstructed from `src/lib/opportunityIdentity.js`,
`engineering/bootstrap/CURRENT_STATE.md`, and `ROADMAP.md`. It documents the decision as
implemented, not a new decision.

---

## Context

PipDoctor needed a stable way to answer one specific question about a trading setup:

> "What opportunity is this?"

Before this capability existed, nothing in the codebase gave two observations of the same
underlying setup a shared identity. Without it, Journal entries, Lookup, and any future
Case grouping would have no key to group or de-duplicate against.

Three closely related questions were explicitly recognized as **out of scope** for this
decision, and deliberately left to future capabilities:

- "Has this opportunity changed?" → Opportunity Signature
- "Is this the same setup (approximately)?" → Opportunity Similarity
- "Should this become part of a continuing case?" → Case Lifecycle

## Decision

Opportunity Identity is a pure, derived string, computed as:

```javascript
createOpportunityId({ pairId, bias }) =>
  `${String(pairId).toUpperCase()}:${String(bias).toUpperCase()}`
```

Canonical form: `PAIR:BIAS`, e.g. `EURUSD:BULLISH`.

Implementation: `src/lib/opportunityIdentity.js`.

It is **not** persisted as its own entity. Every consumer (currently `App.jsx`, feeding both
the Journal log action and Opportunity Lookup) recomputes it on demand from the pair id and
the current diagnosis bias.

## Responsibilities

**Owns:**
- Deriving a stable, canonical identifier string from `(pairId, bias)`.
- Canonicalization (uppercasing both parts) so any consumer can compare Identity values
  directly without re-normalizing.

**Explicitly does NOT own:**
- Detecting whether an opportunity has changed since it was last seen — that's Opportunity
  Signature.
- Fuzzy or graded matching between opportunities — that's Opportunity Similarity.
- Grouping opportunities into a continuing Case, or any notion of lifecycle — that's Case
  Lifecycle.
- Persistence. Identity is never stored as its own record; it is recomputed on demand by
  every consumer.
- Timeframe or session disambiguation — Identity assumes a single implicit timeframe
  application-wide (see Consequences).

## Current / Future Consumers

**Current:**
- `App.jsx` — computes Identity at the moment a trader logs a Journal entry.
- `src/lib/opportunityLookup.js` — matches existing Journal entries against a computed
  Identity via exact string comparison.

**Future (per `ROADMAP.md` and prior session history):**
- Opportunity Similarity — would consume Identity alongside Signature to judge whether two
  *different* Identities represent a similar underlying setup.
- Case Engine / Case Lifecycle — would use Identity as at least part of the key that
  determines which Case a new observation belongs to.

## Rationale

- **Reality over Theory / Smallest Meaningful Increment:** the simplest string that fully
  answers "what opportunity is this" was chosen over a richer identity object, a UUID, or a
  database-backed identity registry — none of which had a validated need yet.
- **Canonicalize at the Boundary:** uppercasing both parts at construction means every
  consumer can compare Identity values directly without re-normalizing.
- Restricting Identity to `pair + bias` only (no timeframe, no session, no confidence) keeps
  it deliberately coarse. This is intentional: Identity is not meant to capture *how* the
  setup currently looks — that is Signature's job.

## Consequences

- Two diagnoses of the same pair with the same bias but very different confidence scores
  (e.g. 55% bullish EURUSD and 90% bullish EURUSD) share the same Opportunity Identity. This
  is intended — Identity answers "what," not "how strong" or "how it has evolved."
- If bias flips (Bullish → Bearish → Bullish again), each state produces a *different*
  Identity (`EURUSD:BULLISH` vs `EURUSD:BEARISH`), even though a trader might reasonably see
  this as one continuing story about EUR/USD. Identity does not currently model that
  continuity — this is the gap Case/Case Lifecycle is meant to eventually close.
- Identity assumes a single implicit timeframe across the whole application (there is no
  timeframe parameter anywhere in the pipeline — see `src/data/twelveDataClient.js`, which is
  called with a hardcoded `"1h"` interval in `App.jsx`). Identity would collide across
  timeframes if multi-timeframe analysis were ever introduced.

## Alternatives Considered

No alternative designs are recorded in `SESSION_HISTORY.md` for this specific capability —
Session #07 is documented as introducing this format directly. No prior format was
superseded.

## Open Questions / Future Considerations

1. Should Identity incorporate timeframe once (if) multi-timeframe diagnosis is introduced?
   Not currently a validated need.
2. Should there be a formal Identity registry/index, rather than recomputing the string on
   every render? No performance or correctness problem has surfaced to justify this yet.
3. How does Identity relate to a future Case? Does a Case have exactly one Identity, or can
   a Case span multiple Identities over its lifecycle (e.g., if bias flips mid-case)? This is
   unresolved and directly blocks Case Engine design.
