# ADR-004: Prescription Lifecycle

**Status:** Accepted (Reconstructed) — documents the current implementation, which is
partial relative to its own title.
**Reconstruction note:** This file was found empty during Engineering Session #12's Phase 0
Capability Review. It has been reconstructed from `src/engine/diagnosticEngine.js` and
`src/components/PrescriptionPanel.jsx`. Unlike ADR-001 through ADR-003, there is no
lifecycle to document — this ADR records that fact explicitly, since the title
("Prescription Lifecycle") implies more than currently exists.

**Follow-up (Session #13):** This ADR's central finding — *"there is no Prescription domain
module"* — is now out of date. `ADR-007 (The Prescription Domain)` introduced **Prescription
v1**: a frozen, immutable snapshot (`recommendation`, `riskFlag`, `reasoning`, `displayText`,
`color`, `entry`, `stop`, `target`), assembled at logging time and stored per Journal Entry.
This resolves two of this ADR's own Open Questions directly — `deriveAction`'s recommendation
text and the Entry/Stop/Target values are now owned by a real Prescription concept, not left
inside Diagnose. What this ADR still correctly describes as unresolved: Position Size and
Risk:Reward remain live-only Derived Metrics, never frozen (`ADR-007`'s own explicit
boundary); and the actual **lifecycle** this ADR is named for — position/broker state,
`continue`/`scale`/`wait`/`close`/`reassess` transitions — still does not exist. This ADR's
title continues to describe a capability that hasn't been built; `ADR-007` describes the
one that has.

---

## Context

Product Vision's third pillar, "Prescribe," calls for recommending Entry, Stop Loss, Take
Profit, and Risk. `ROADMAP.md` separately describes a future **Prescription Engine**
capability that would "transform diagnosis into structured trading guidance" — continue
monitoring, scale position, wait, close, reassess — consuming domain information rather than
recreating it. The word "Lifecycle" in this ADR's title implies prescriptions that persist
and evolve as an opportunity develops.

## Decision (as currently implemented)

There is no Prescription domain module and no lifecycle. "Prescribe" is currently split
across two unrelated places that do not share a contract:

1. **`diagnosticEngine.js` → `deriveAction(bias, confidence)`** — returns one of four
   hardcoded strings (e.g., *"Look for buying opportunities on pullbacks."*), computed as
   part of Diagnosis itself, not as a separate concept. This is the only place "what should
   the trader do" is answered today.
2. **`PrescriptionPanel.jsx`** — a stateless risk-sizing calculator. Given the pair's
   already-fixed `entry`/`stop`/`target` (set upstream in `buildLivePair.js` or the mock pair
   data) plus trader-supplied `accountSize` and `riskPercent`, it computes stop distance in
   pips, risk:reward (`calcRR`), max dollar loss, and suggested lot size
   (`calcPositionSize`) — both pure functions, but defined inside `diagnosticEngine.js`
   rather than a Prescription-owned module.

Neither of these is a "Prescription" in the Roadmap's sense: neither knows about Case state,
neither persists, and neither can express the intermediate lifecycle states ("continue
monitoring," "scale," "reassess") the Roadmap names.

## Responsibilities

**Owns, today, informally (no dedicated module exists):**
- `deriveAction()` — the one-line recommendation string, currently housed in
  `diagnosticEngine.js`.
- `calcPositionSize` / `calcRR` — sizing and risk:reward math, also currently housed in
  `diagnosticEngine.js`.
- `PrescriptionPanel.jsx` — the UI rendering the sizing calculator.

**Explicitly does NOT own — today, and should not own even once properly built:**
- Diagnosis itself (confidence, bias, confluences). Prescription should consume this, not
  compute it.
- Case state or lifecycle transitions. There is no Case for Prescription to attach to yet,
  so it cannot track "improving" vs. "deteriorating" — this is the core reason no real
  lifecycle exists today.
- Position or broker state. There is no tracked open position anywhere in the application.
- Outcome recording. That belongs to the Journal / `outcomeRecord.js`.

## Current / Future Consumers

**Current:**
- `DiagnosisReport.jsx` — displays the `action` string produced by `deriveAction()`.
- `PrescriptionPanel.jsx` — the sole consumer of `calcPositionSize`/`calcRR`.
- Journal (via `App.jsx`) — stores the action string and the entry/stop/target values at
  logging time.

**Future:**
- Case Engine — a real Prescription Lifecycle needs Case state to exist before it can
  meaningfully transition between continue-monitoring / scale / wait / close / reassess, as
  described in `ROADMAP.md`.

## Rationale

Per **Reality over Theory / Smallest Meaningful Increment**, the position-sizing calculator
is a reasonable, legitimate first increment: it delivers real value (concrete lot sizing)
without requiring Case Engine to exist first, since a Case is the natural anchor for any
real lifecycle ("this prescription changed from wait → scale as the case improved"). Building
the sizing calculator now and deferring the lifecycle was not an oversight — it was the
smaller, immediately useful slice of a larger, correctly-deferred capability.

However, placing `deriveAction`'s recommendation text *inside* Diagnosis, and placing
`calcPositionSize`/`calcRR` inside `diagnosticEngine.js` rather than a Prescription-owned
file, was not a deliberate architectural choice recorded anywhere — it reads as incidental
convenience rather than an intentional decision. This ADR flags that distinction rather than
attributing it a rationale it doesn't have on record.

## Consequences

- The Diagnose/Prescribe boundary that the Vision treats as two of five distinct pillars is
  currently blurred: Diagnosis emits a prescription-like recommendation string, and
  "Prescription" math lives in the Diagnose engine file.
- There is no representation anywhere in the app of an open position or an in-progress
  prescription that could be "scaled," "closed," or "reassessed" — those verbs from the
  Roadmap have no corresponding state to act on today. Introducing a real Prescription
  Lifecycle will require deciding what a "position" even means in an app that currently has
  no broker integration and only records outcomes after the fact via manual tagging
  (`win`/`loss`/`breakeven`/`pending` in the Journal).
- A future Prescription Engine will need to either wrap or relocate `calcPositionSize` and
  `calcRR`; they cannot be reused as-is without deciding where they belong.

## Alternatives Considered

Not recorded. No prior design for Prescription is referenced elsewhere in the documentation.

## Open Questions / Future Considerations

1. Should `calcPositionSize`/`calcRR` be relocated to a dedicated Prescription module now, as
   a pure naming/boundary fix, independent of whether the full lifecycle is built? This does
   not require Case Engine and could be a smaller, earlier increment than the full
   Prescription Engine.
2. Should `deriveAction`'s recommendation move out of `diagnosticEngine.js` into that same
   Prescription module, so Diagnose stops emitting prescription-shaped output? Same
   reasoning as above.
3. What does "scale," "close," or "reassess" mean in an application with no broker
   integration and no tracked open position? Does Prescription Lifecycle presuppose broker
   connectivity, or can it be meaningfully defined purely in terms of trader
   self-acknowledgment (e.g., the trader manually marks a prescription as acted on)?
   Unresolved.
4. Is Prescription Lifecycle dependent on Case Engine existing first (a lifecycle needs
   something to attach to), or could a minimal version exist per-Journal-Entry without a
   Case? Not decided — directly related to the open Case Engine question in ADR-002.
