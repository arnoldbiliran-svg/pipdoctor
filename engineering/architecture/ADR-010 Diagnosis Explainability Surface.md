# ADR-010: Diagnosis Explainability Surface

**Status:** Accepted — new decision, Engineering Session #19. First of three sequenced packages
identified in this session's architecture review (`ADR-010` → `ADR-011` Evidence Capture →
`ADR-012` Clinical Analytics), deliberately isolated from the other two. Closes `ADR-003`'s own
Open Question #2, open since that ADR was written: *"Should the UI expose the existing
per-confluence point breakdown... rather than only a summarized sentence?"*

## Context

The architecture review preceding this ADR (EOS Phase 0, conducted directly against `a96a8a0`)
found that a structured explainability surface requires no new domain modeling: `diagnose(pair)`
already returns `active` (every contributing confluence, with `key`/`label`/`points`), and
`pair.confluences` (already in scope wherever `diagnose(pair)` is called) contains the full set,
active and inactive. `DiagnosisReport.jsx` currently renders only the prose `explanation`
sentence; the structured data is computed and available but not surfaced there.

**A second Phase 0 pass, done specifically to draft this ADR, found something the original
review missed: this data is already surfaced, just not in the shape requested.**
`ConfluencePanel.jsx` exists, is imported and rendered in `App.jsx` (line 210, alongside
`DiagnosisReport`), and already iterates `pair.confluences` — every confluence, active and
inactive — rendering each with a ✓/– flag, its `label`, and its `points`. **This is not a net-new
UI feature. It's a refinement of an existing, already-shipped, already-wired component.** The
actual gap against what's being asked for: the confluences are rendered as one intermixed list,
distinguished only by a flag icon and border color, not as two separately-labeled groups
("Contributing Signals" vs. "Signals Evaluated but Not Present"). A second, smaller issue found
in the same pass: `.confluence-points` renders `+{c.points}` unconditionally, including for
inactive confluences — showing a point value next to a confluence that contributed nothing risks
being read as "this contributed," when `c.points` is the confluence's fixed potential weight, not
points actually earned.

This changes the scope of this package from "add a panel" to "split `ConfluencePanel` into two
clearly labeled groups, and stop showing a point value for confluences that didn't earn one" —
smaller, lower-risk, and touching one already-tested file rather than introducing a new one.

## Decision

`ConfluencePanel.jsx` is restructured to render two explicitly labeled sections instead of one
intermixed list:

1. **Contributing Signals** — confluences where `active === true`, each showing `label` and
   `+{points}`, exactly as today.
2. **Signals Evaluated but Not Present** — confluences where `active === false`, each showing
   only `label` — no point value, since showing one would misrepresent a non-contribution as a
   partial one.

Both sections read from the same `pair.confluences` array already passed into this component
today. No new prop, no new data source, no change to what `diagnose(pair)` computes or returns.

The existing "Total confidence" footer is unchanged.

## Responsibilities

**`ConfluencePanel.jsx` owns:**
- Presenting the full confluence picture — what contributed and what was evaluated but didn't —
  grouped for scannability rather than requiring the trader to read a flag icon per row.

**`ConfluencePanel.jsx` explicitly does NOT own, and this package does NOT touch:**
- `diagnosticEngine.js` — no changes to scoring, weights, confidence calculation, or what
  `diagnose()` returns. This package is a pure consumer of already-computed output.
- Prescription, Journal persistence, or the Backtester — unrelated, untouched.
- Evidence or Clinical Analytics — explicitly deferred to `ADR-011`/`ADR-012`, not started here.
- Any new domain concept or persisted data shape.

## Current / Future Consumers

**Current:** `App.jsx`, which already renders `<ConfluencePanel pair={pair}
confidence={diagnosis.confidence} />` — unchanged by this package; no prop signature change.

**Future:** the same restructured section grouping is the natural shape `ADR-011`'s Evidence
record would eventually persist (contributing vs. non-contributing confluences, one immutable
snapshot) — this package doesn't build that, but validates the grouping against real UI use
before that shape gets frozen into a persisted record, which was one of this session's own
stated reasons for sequencing explainability before Evidence capture.

## Rationale

Splitting into two labeled groups rather than leaving the flag-differentiated single list matches
what was actually requested (*"Show the evaluated-but-inactive confluences **separately**"*) and
what the original design discussion for this capability, several sessions back, specifically
called for — a "Contributing Signals" / "Signals Evaluated but Not Present" split, not a combined
list with a visual marker. Dropping the point value for inactive confluences follows directly
from `DOMAIN_MODEL.md`'s own Confluence definition: `points` is "score contribution," which is
definitionally zero for a confluence that isn't active — showing its potential weight instead
invites misreading.

Refining the existing component rather than building a new one avoids two panels independently
rendering overlapping confluence data (a real risk this Phase 0 pass specifically checked for
before proposing anything), and keeps the change small: one file's rendering logic, no new data
plumbing, no new files beyond the CSS this needs.

## Consequences

- Closes `ADR-003`'s Open Question #2.
- The `pattern` confluence key — confirmed live in `src/data/pairs.js` but missing from
  `DOMAIN_MODEL.md`'s canonical Confluence key list (validated in Session #09, never updated
  since) — is corrected in the same session this ADR is written, but **recorded as its own,
  separate documentation correction, not part of this ADR's decision**, per explicit instruction.
  See `DOMAIN_MODEL.md`'s Confluence section for that note.
- No behavioral risk to `diagnosticEngine.js` — this package cannot introduce a scoring
  regression, since it never reads from or writes to anything scoring-related; verified by
  diff review before commit (nothing outside `ConfluencePanel.jsx` and `index.css` touched).

## Alternatives Considered

- **Build a new, separate "Contributing Signals" component inside `DiagnosisReport.jsx`**, as
  originally scoped before this ADR's own Phase 0 pass found `ConfluencePanel` already doing
  most of this job. Rejected once found — would have produced two panels independently
  rendering the same `pair.confluences` data, a duplication risk with no offsetting benefit.
- **Leave `ConfluencePanel` as a single intermixed list, only fixing the misleading points
  display.** Rejected — doesn't satisfy the explicit "separately" requirement, and the two-group
  split is the smaller conceptual change once the points-display issue is being fixed anyway.

## Open Questions / Future Considerations

1. Should `ConfluencePanel`'s h2 title ("Confluence panel") be reworded now that its content is
   organized around "Contributing" vs. "Not Present" rather than a flat list? Not changed in this
   package — a title wording decision is a smaller, separate call the Project Owner may want to
   make directly rather than have bundled into this ADR's scope.
2. Confirmed during this session's Phase 0 that `pair.confluences` is already available wherever
   `ConfluencePanel` is rendered — no prop-drilling changes needed. If a future package moves
   confluence data further from `App.jsx` (unlikely, not planned), this assumption should be
   re-checked.
