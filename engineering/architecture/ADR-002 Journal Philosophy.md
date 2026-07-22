# ADR-002: Journal Philosophy

**Status:** Accepted (Reconstructed) — documents the current implementation as of
Engineering Session #11.
**Reconstruction note:** This file was found empty during Engineering Session #12's Phase 0
Capability Review. It has been reconstructed from `src/hooks/useJournal.js`,
`src/analysis/journalTrust.js`, `src/analysis/outcomeRecord.js`, `src/lib/opportunityLookup.js`,
`docs/PRODUCT_VISION.md`, and `docs/NORTH_STAR.md`. Where the implementation and the stated
vision diverge, that divergence is documented explicitly below rather than resolved.

---

## Context

Product Vision states PipDoctor should follow "the evolution of a trading idea — from its
initial detection through diagnosis, observation, refinement, and eventual outcome," and
that this "transforms the journal into a learning system rather than a historical ledger."
North Star adds the Product Principle: "Opportunities evolve into Cases. Every Case has a
lifecycle."

The Journal is the mechanism responsible for "Remember" in the Product Vision's five
capabilities.

## Decision

As implemented, a Journal Entry is a flat, independent record created at the moment a
trader clicks "Log":

```javascript
{
  opportunityId, loggedAt, pairId, pairName, bias, confidence, stars, action,
  riskLevel, activeConfluenceLabels, entry, stop, target, dataMode,
  outcome: "pending", closedAt: null,
}
```

- Storage: browser `localStorage`, under key `pipdoctor_journal_v1`
  (`src/hooks/useJournal.js`). No backend.
- Mutation: `outcome` (and `closedAt`) can be changed at any time via `updateEntry`, exposed
  in the UI as four buttons (`pending` / `win` / `loss` / `breakeven`) with no restriction on
  reversing a prior outcome back to `pending`.
- Trust: `src/analysis/journalTrust.js` defines Trusted History as entries where
  `dataMode === "live"`. Demo-mode entries are excluded from statistics (`outcomeRecord.js`)
  and from Opportunity Lookup matching, so practice logging cannot make a real setup look
  falsely "already logged" or distort the win rate.
- Continuity: `src/lib/opportunityLookup.js` performs **exact-match retrieval only** —
  it tells the trader that prior entries with the same Opportunity Identity exist, but it
  does not merge them, does not track how the setup changed between logs, and does not
  group them into any larger unit.

## Responsibilities

**Owns:**
- Creating, persisting, and retrieving Journal Entries in `localStorage`.
- Defining the field set that constitutes a Journal Entry.
- Mutating an entry's `outcome` and `closedAt` state via `updateEntry`.
- Holding the raw entry data that `journalTrust.js` and `outcomeRecord.js` filter and
  summarize.

**Explicitly does NOT own:**
- Determining whether two entries represent the same evolving Case — there is no grouping
  or continuity logic here; each entry is independent.
- Computing statistics or analytics over entries — that belongs to `outcomeRecord.js` (a
  consumer of the Journal, not part of it).
- Computing Opportunity Identity itself — delegated to `src/lib/opportunityIdentity.js`.
- Exact-match retrieval logic — delegated to `src/lib/opportunityLookup.js`.
- Deciding what counts as "trusted" history — delegated to `src/analysis/journalTrust.js`,
  which reads Journal Entries but owns the trust rule itself.

## Current / Future Consumers

**Current:**
- `JournalPanel.jsx` — the UI for viewing, logging, and updating entries.
- `src/lib/opportunityLookup.js` — reads entries to find prior matches by Identity.
- `src/analysis/journalTrust.js` / `src/analysis/outcomeRecord.js` — read entries to compute
  Trusted History and win rate statistics.

**Future:**
- Case Engine — would need to read, and quite possibly restructure how it relates to,
  Journal Entries (see Open Questions below on whether entries become child records of a
  Case or Cases are derived over them).
- Clinical Analytics / pattern recognition — would consume entries at larger scale than the
  current win-rate calculation.

## Rationale

- **Reality over Theory:** localStorage-only persistence was accepted as sufficient for the
  current single-user, pre-backend stage of the product, rather than building server
  infrastructure ahead of a validated need.
- **Trusted History as a derived rule, not a new Core Domain Concept:** documented in
  `journalTrust.js` itself as intentionally *not* elevated to a first-class domain concept —
  it is a filter over Journal Entry, not an entity of its own.
- Allowing free correction of `outcome` was a pragmatic choice: traders sometimes need to fix
  a mis-clicked result. No stricter append-only correction model has been designed or
  requested.

## Consequences — and an explicit tension with the stated Vision

**This is where implementation and vision currently diverge, and that divergence should be
stated plainly rather than smoothed over:**

The Product Vision explicitly contrasts PipDoctor with journals that record "isolated trade
entries" as a "historical ledger." As implemented today, each Journal Entry **is** an
isolated record of one logged moment. Opportunity Lookup can tell a trader "you've logged
`EURUSD:BULLISH` 3 times before," but nothing connects those three log events into one
continuing story — there is no record of the setup's confidence rising from 62% to 81%
across those three logs, no state transition history, and no notion of the opportunity
"resolving." In its current form, the Journal is closer to the ledger the Vision says
PipDoctor is not, than to the evolving-Case model the Vision and North Star describe.

This gap is being tracked as the **Case / Case Lifecycle** capability (see `ROADMAP.md` and
the Session #12 Phase 0 Capability Review), not resolved by this ADR. This ADR documents the
Journal's current, real behavior; it does not claim the Journal already fulfills the Case
vision.

Other consequences:

- No cross-device sync or backup; clearing browser storage silently loses all journal
  history.
- Free mutation of `outcome` means the Journal cannot currently answer "what did the trader
  originally record before correcting it" — there is no audit trail.

## Alternatives Considered

Not recorded in `SESSION_HISTORY.md`. The flat-entry, localStorage-backed design appears to
be the original implementation rather than a decision made after evaluating alternatives.

## Open Questions / Future Considerations

1. When Case Engine is designed, does a Journal Entry become a child record of a Case, or is
   a Case computed as a derived grouping *over* existing, unchanged Journal Entries? This is
   the central open question raised by the Phase 0 review and is unresolved.
2. `SESSION_HISTORY.md` already notes that **Journal Entry** is referenced throughout the
   documentation but has never been formally defined as a Core Domain Concept in
   `DOMAIN_MODEL.md`. That gap predates this ADR and remains open.
3. Should outcome correction be restricted (e.g., append-only correction log, or a
   confirmation step before reverting a closed entry to `pending`)? Not currently decided.
4. Should Journal persistence move off `localStorage` before or as part of Case Engine work,
   given that Cases likely need more relational structure than flat entries provide?
   Undecided — a real architectural fork point for the next phase.
