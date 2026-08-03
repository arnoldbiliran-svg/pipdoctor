# ADR-006: Case History

**Status:** Accepted — new decision, Engineering Session #12.
**Note:** Unlike ADR-001 through ADR-005, this ADR is not a reconstruction — it documents a
capability designed and implemented during this session, following EOS Phase 1 Validation
and Phase 2 Implementation Planning.

---

## Context

`ROADMAP.md` previously stated, as an established dependency, that a "Case Engine" capability
required Opportunity Identity, Opportunity Signature, and Opportunity Similarity before it
could be built. This claim was written before any Case implementation existed to test it
against.

Separately, Session #12's Phase 0 Capability Review (comparing Product Vision / North Star
against the implementation) identified a real, validated unmet need: the trader currently
sees repeated logs of the same setup as isolated Journal entries, with no way to see how the
setup's diagnostic state evolved across those logs — despite the Product Vision explicitly
saying the Journal should "follow the evolution of a trading idea," not read as a "historical
ledger" (see ADR-002).

EOS Phase 1 Validation treated the Roadmap's stated dependency as a hypothesis, not a given,
and tested it directly against this specific, narrower need — not against the broader,
undifferentiated idea of "Case."

## Decision

**Opportunity Similarity is not required for this capability.** The validated need is fully
answered by grouping Journal entries that share one *exact* Opportunity Identity, in
chronological order, with a simple derived summary. Similarity's actual job — comparing
*different* Identities — was never called for for this scope.

**Case History v1**, implemented in `src/lib/caseHistory.js`, is a pure function:

```javascript
buildCaseHistory(matchedEntries, opportunityId) => {
  opportunityId,
  events,            // matched entries, sorted by loggedAt ascending
  firstLoggedAt,
  lastLoggedAt,
  status: "new" | "tracking" | "resolved",
  trend: "improving" | "deteriorating" | "stable" | "insufficient-data",
} | null
```

- `status` is derived from the *latest* event only: `"new"` (exactly one event, still
  pending), `"tracking"` (2+ events, latest still pending), `"resolved"` (latest event's
  `outcome !== "pending"`).
- `trend` compares the two most recent observations (not the first-ever observation) to
  avoid historical averaging masking a recent reversal. A confidence delta within ±10 points
  is treated as `"stable"`; a single event yields `"insufficient-data"`.
- The module does not perform the Identity matching itself — it expects to be given entries
  already matched, typically via `findOpportunityMatches()` (`opportunityLookup.js`,
  Session #10), itself typically restricted to `getTrustedHistory()` (`journalTrust.js`).

## Responsibilities

**Owns:**
- Deriving `status` and `trend` from an already-matched, single-Identity set of Journal
  entries.
- Chronological ordering of those entries by `loggedAt` (explicit sort, not reliance on
  incidental array order — `useJournal.js` prepends new entries, so insertion order alone
  would be unreliable).

**Explicitly does NOT own:**
- Finding entries that share an Opportunity Identity — that's Opportunity Lookup's job
  (`findOpportunityMatches`).
- Determining which entries count as trustworthy evidence — that's `journalTrust.js`'s job
  (`getTrustedHistory`).
- Comparing *different* Opportunity Identities — that would be Opportunity Similarity's job,
  and this module has no dependency on it.
- The formal Case Lifecycle state machine (open/improving/deteriorating/resolved/archived)
  from `ROADMAP.md`. `status` here is a separate, lighter v1 vocabulary describing what
  PipDoctor currently knows, not a market-behavior prediction and not an early draft of that
  state machine.
- Splitting a recurring Identity into separate sequential cases after it resolves and is
  logged again later — v1 treats all matched entries as one continuous case regardless of
  time gaps between them. This is a deliberate, stated non-goal, not an oversight.
- Any new persistence. A Case History is computed at read time; nothing about it is stored.

## Current / Future Consumers

> **Incident note (added during workspace synchronization review, undated relative to original
> ADR sessions):** the "Current" consumers below are no longer accurate as of commit `40e0ad0`.
> `App.jsx` no longer computes or passes `caseHistory`. See `engineering/incidents/EI-001
> Prescription and Case History Integration Loss.md` for the full investigation. Left
> unmodified below per this project's own convention of recording corrections as notes rather
> than silently rewriting prior claims.

**Current:**
- `App.jsx` — computes `caseHistory` via `buildCaseHistory(existingMatches, opportunityId)`,
  alongside the existing Opportunity Lookup computation.
- `DiagnosisReport.jsx` — consumes `caseHistory.trend` to enrich the existing "already logged"
  indicator (Session #10) with a plain-language confidence trend. Does **not** currently
  surface `caseHistory.status` — no UI consumer for it exists yet.

**Future:**
- A grouped Journal view (`JournalPanel.jsx`) showing full Case histories, rather than only
  a flat entry list, was identified as a natural v1.1 follow-on during Phase 2 Implementation
  Planning but was deliberately left out of this increment's scope.
- The broader Case Engine capability (cross-Identity continuity, formal Case Lifecycle) would
  likely consume `buildCaseHistory`'s output as a building block, extending rather than
  replacing it.

## Rationale

Per **Reality over Theory** and **Prefer the simplest domain concept that completely
answers the current business question** (Session #09), the validated need did not require
comparing different Identities, so Similarity was correctly excluded rather than
pre-emptively integrated. Per **Smallest Meaningful Increment**, `status`'s full Lifecycle
treatment and cross-Identity continuity were both deliberately deferred as separate,
not-yet-validated capabilities, rather than bundled into this one. Per **Creation ≠
Integration** (already demonstrated by Opportunity Signature, Session #08), `status` was
built into the data contract because it's cheap and may have a consumer soon, but was not
forced into the UI without one.

A notable discovery during Phase 2 Implementation Planning: this capability required almost
no new logic. `findOpportunityMatches()` (Opportunity Lookup) already performs the exact
grouping-by-Identity that Case History needs — `buildCaseHistory` is a thin summarization
layer over two already-existing, already-integrated modules, not a new subsystem. This is a
stronger validation outcome than Phase 1 anticipated: it means Case History v1's real
implementation cost was smaller than even its narrowed, validated scope suggested.

## Consequences

- `ROADMAP.md`'s dependency graph is corrected: the capability once labeled "Case Engine" is
  now split into Case History v1 (complete, depends only on Identity + Journal) and the
  broader Case Engine (Planned, may still depend on Opportunity Similarity for cross-Identity
  continuity — that part of the original claim was not disproven, only correctly rescoped to
  a capability that hasn't been built).
- The Journal-as-ledger tension documented in ADR-002 is partially, not fully, addressed:
  Case History lets a trader see a setup's trend across repeated *exact*-Identity logs, but
  it does not yet address the Vision's fuller claim of tracking "the evolution of a trading
  idea" across a bias change — that remains the broader Case Engine's job.
- `status`'s presence in the data contract without a UI consumer means a future contributor
  could reasonably ask why it exists. This ADR is the answer: it costs nothing to compute
  alongside `trend`, and building it now avoids re-deriving the same logic when a consumer
  (e.g. a grouped Journal view) eventually needs it — consistent with how Signature was built
  ahead of Lookup needing it.

## Alternatives Considered

- **Persisting Case as a first-class entity**, separate from Journal Entries. Rejected for
  v1: no validated need requires it, and it would have introduced new storage before the
  domain concept itself was proven — contrary to **Validate Domain First**.
- **A full Case Lifecycle state machine as part of this increment.** Rejected: the validated
  need only calls for a status describing current knowledge, not enforced state transitions.
  Building the state machine now would have been speculative completeness, the same mistake
  Similarity's original review (Session #09) was careful to avoid making in the other
  direction.
- **Comparing the latest confidence against the first-ever confidence for `trend`.**
  Considered and rejected in favor of comparing the two most recent observations, since
  averaging against old history could mask a genuine recent reversal — this was a deliberate
  refinement made during Phase 2 review, not the original plan.

## Open Questions / Future Considerations

1. Should a recurring Opportunity Identity that resolves and is later logged again be split
   into separate Cases? Deferred — no validated need for this yet, and doing so would require
   a segmentation rule that doesn't currently exist anywhere in the codebase.
2. Should `caseHistory.status` gain a UI consumer (e.g. in a future grouped Journal view),
   and if so, should its vocabulary change to align with the eventual Case Lifecycle state
   machine, or remain a permanently separate, lighter concept? Not decided.
3. Is `TREND_THRESHOLD = 10` the right cutoff? It's a working default, not a backtested
   value — connects to the same open question ADR-003 raises about Confidence Scoring's
   weights being illustrative rather than validated.
4. When (if) the broader Case Engine capability is eventually validated, does it extend
   `buildCaseHistory`'s contract, or does it wrap/compose it as a separate layer? Not decided
   — a natural question for that capability's own future Phase 1 Validation.
