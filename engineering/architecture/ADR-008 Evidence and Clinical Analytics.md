# ADR-008: Evidence and Clinical Analytics

**Status:** Accepted — new decision, Engineering Session #16. Resolves a naming ambiguity
deferred since Session #13; does not itself implement anything. Evidence and Clinical Analytics
both remain **Planned** after this ADR — only their names, boundary, and relationship are
decided here.

## Context

`SESSION_HISTORY.md` names PipDoctor's six-stage clinical pipeline, established in Session #13
alongside Prescription: Symptoms → Diagnosis → Prescription → Trader Decision → Outcome →
**Evidence** — with Evidence described as a retrospective analytical layer that "must always
evaluate what PipDoctor actually prescribed at the time," built only from immutable historical
records.

Separately, `ROADMAP.md` has carried a `## Clinical Analytics` entry since this repository's
second commit (`6e18cb2`) — before the six-stage pipeline existed at all — with Purpose
"Provide insights into historical decision quality," naming diagnostic accuracy, confidence
distribution, and prescription outcomes as candidate capabilities.

`CURRENT_STATE.md` has recorded, across three consecutive sessions (#13, #14, #15), an
unresolved item: "Evidence Engine vs Clinical Analytics naming decision — deliberately
deferred." This ADR was triggered by a design review request for an "Explainable Decision
Engine" — per-recommendation explainability plus cross-trade signal-attribution analytics for
the Backtester — which, on inspection against the repository, turned out to be a fully-specified
version of this exact deferred capability, making further deferral untenable.

**Cross-checked independently before finalizing:** a second, separately-conducted review of the
same repository (same git-history dating method, same conclusion: two layers, not one name)
arrived at this identical resolution before this ADR was closed out, and contributed two
refinements folded in below — the fuller intended Evidence record shape (Symptoms, Trader
Decision, and Lessons alongside Diagnosis/Prescription/Basis/Outcome) and the explicit "SHALL
NEVER" isolation rule under Clinical Analytics' Responsibilities.

## Decision

Evidence and Clinical Analytics are not two names for one capability. They are two layers, and
the three-session ambiguity existed because only one of them had been precisely defined before
now:

- **Evidence** is the **per-record** layer: one immutable snapshot per historical case, capturing
  what was diagnosed, what was prescribed, the Confluence basis that produced that Prescription,
  and — once resolved — the Outcome. It answers *"what actually happened, and why did PipDoctor
  recommend it at the time?"* for one specific case.
- **Clinical Analytics** is the **aggregate** layer: statistics computed *over many* Evidence
  records — diagnostic accuracy, confidence calibration, individual and combined confluence
  performance, recurring patterns. It answers *"what have we learned, across many cases, from
  the Evidence we've recorded?"*

This forms a hierarchy, not a fork:

```
Diagnosis → Prescription → Evidence (one record) → [many] → Clinical Analytics (aggregate)
```

which maps directly onto the clinical metaphor the whole product is built on: Diagnosis answers
*what does the market say*, Prescription answers *what should I do*, Evidence answers *what
actually happened*, Clinical Analytics answers *what have we learned*.

**Evidence is immutable. Clinical Analytics is reproducible because of it — not by separate
design effort.** Once an Evidence record is written, it is never recomputed, re-scored, or
updated as `diagnosticEngine.js` evolves — the same principle already established for
Opportunity Signature and Prescription, extended here to the record that pairs a Prescription
with its eventual Outcome. Because Clinical Analytics is constitutionally forbidden from reading
anything except Evidence records (see the SHALL NEVER rule under Responsibilities, below),
re-running the same Clinical Analytics aggregation against the same set of Evidence records must
always produce the same statistics — regardless of how many times the Diagnosis Engine's weights
have changed since those records were written. Reproducibility is not a property Clinical
Analytics has to separately guarantee; it falls directly out of the fact that its only input is
already frozen. If Clinical Analytics is ever refactored to read anything else — a live
Diagnosis, a raw Journal entry, a Backtest trade record directly — this guarantee breaks
silently, which is precisely why the isolation rule is written as a SHALL, not a preference.

### Architecture Diagram

```text
Diagnosis                    (real-time, existing — ADR-003)
    │
    │  bias, confidence, riskLevel, active Confluences
    ▼
Prescription                 (existing — ADR-007; integration currently broken, EI-001)
    │
    │  recommendation, riskFlag, reasoning
    ▼
Evidence                     (Planned — this ADR)
    │  ─ one immutable record per historical case ─
    │
    │  Symptoms · Diagnosis · Prescription · Confluence Basis
    │  Trader Decision · Outcome · Lessons
    │
    │  ═══════════════ immutability boundary ═══════════════
    │  nothing below this line may write back above it,
    │  and nothing above it may be read from below it
    ▼
        [ many Evidence records accumulate over time ]
    │
    ▼
Clinical Analytics           (Planned — this ADR)
    │  ─ aggregate over many Evidence records only ─
    │
    ▼
Win rate by Confluence · Confluence combinations · Confidence
calibration · Diagnostic accuracy trends · Recurring patterns
```

The immutability boundary is the load-bearing part of this diagram, not decoration: it is what
makes Clinical Analytics reproducible (re-aggregating the same Evidence records always yields
the same statistics) and what keeps the Diagnosis Engine free to evolve without silently
rewriting history — the exact failure mode `EI-001` documents happening to a *different* pair of
capabilities (Prescription and Case History) when an unrelated refactor was allowed to reach
across a boundary undetected.

**Resolution mechanism, not just a name pick:** `Clinical Analytics` is kept as the Roadmap entry
name (unchanged, since it already matched this project's Roadmap-naming convention — noun-phrase
capability names). `Evidence` is added as its own Roadmap and Domain Model entry, one layer
beneath it, rather than either name being retired. See `ROADMAP.md` and `DOMAIN_MODEL.md` for the
resulting entries.

## Responsibilities

**Evidence owns (once implemented):**
- Capturing, per historical case, one immutable record spanning the full pipeline that produced
  it: the Symptoms (active/inactive Confluences) present, the Diagnosis, the Prescription that
  followed, the Confluence Basis (raw values, not just the `active` boolean) behind each
  contributing confluence, the Trader Decision (currently reserved but unbuilt — `traderAction`),
  the Outcome, and — once a case is closed — any Lessons worth carrying forward. Not every field
  is buildable today (Trader Decision and Lessons have no current implementation to draw from);
  listing the full intended shape here is deliberate, so a first increment doesn't accidentally
  under-scope what Evidence is *for* even though it will under-deliver what Evidence *contains*
  at first.
- Immutability once recorded — the same principle already established for Opportunity Signature
  and Prescription: a historical Evidence record must never be recomputed when diagnostic
  algorithms evolve.

**Evidence explicitly does NOT own:**
- Real-time scoring or the confidence math itself — that remains Diagnose's responsibility
  (`ADR-003`), unchanged by this decision.
- Aggregation or statistics across records — that is Clinical Analytics' responsibility,
  layered on top, not folded into Evidence.
- Deciding trade eligibility, position sizing, or lifecycle state — those remain Diagnose,
  Prescription, and the still-Planned Prescription Lifecycle (`ADR-004`) respectively.

**Clinical Analytics owns (once implemented):**
- Grouping many Evidence records by confluence key, confluence combination, and confidence
  bucket, and computing win rate / calibration per group.

**Clinical Analytics explicitly does NOT own:**
- Recording individual outcomes — that's Evidence's job; Clinical Analytics has no direct
  relationship to raw Journal or Backtest entries, only to Evidence records built from them.
- Deriving anything directly from Diagnosis or Prescription. Formalized as a rule, not just a
  preference: **Clinical Analytics SHALL NEVER read from Diagnosis or Prescription directly —
  only from immutable Evidence records.** This is what makes Clinical Analytics' output stay
  historically honest as `diagnosticEngine.js` itself evolves: a Diagnosis re-run today against
  yesterday's price action would use today's weights, silently corrupting any statistic computed
  from it. Evidence exists specifically to prevent that — it is the frozen record Clinical
  Analytics is allowed to depend on instead.
- Feeding its findings back into `diagnosticEngine.js`'s weights automatically. Per NORTH_STAR's
  "Explainability over automation" and the design review's own stated constraint ("this feature
  must never evolve into 'choose whatever combination historically won most'"), any weight
  change Clinical Analytics' findings might motivate is a human engineering decision made in a
  future session, not a capability of Clinical Analytics itself.

## Current / Future Consumers

**Current:** None. Neither concept is implemented; this ADR is a naming and boundary decision
only, per explicit instruction to resolve naming before any implementation.

**Future:**
- **Backtester** (`src/analysis/backtest.js`) — already computes `diag.active` (the exact
  confluence list Evidence needs) per simulated trade and currently discards it before pushing
  the trade record. The natural first producer of Evidence records.
- **A future per-trade Explainability Panel** — would consume a single Evidence record to answer
  "why did PipDoctor recommend this specific trade," using the Confluence basis already
  computed at diagnosis time.
- **A future Clinical Analytics view in `BacktestPanel.jsx`** — would consume many Evidence
  records, extending the same bucket-aggregation pattern `summarize()` already uses for the
  existing confidence buckets.
- **Journal** (`useJournal.js`) — a plausible future producer of Evidence records for real
  (non-backtest) trades, once Prescription's integration gap (`EI-001`) is closed; not decided
  here, listed as a live open question below.

## Rationale

The two terms were not competing proposals arrived at independently — they were written five
commits apart, `Clinical Analytics` first. `git log --reverse` confirms `Clinical Analytics`
entered in this repository's second commit (`6e18cb2`), before any domain modeling had happened
at all; `Evidence` entered in Session #13's commit (`4179663`), as part of the same careful
domain-modeling pass that produced Prescription as a first-class concept. Comparing their actual
stated definitions side by side (Evidence: singular, per-prescription, retrospective validation
of one case; Clinical Analytics: plural, "insights into historical decision quality" across
cases) shows a genuine distinction was already present in the source material — it just hadn't
been noticed, because nothing had been built against either definition yet to force the
question. This follows `DOMAIN_MODEL.md`'s own "Reality Over Theory" principle: the boundary
was discovered by reading what was already written carefully, not invented to resolve a
disagreement.

This also follows the same precedent `SESSION_HISTORY.md` already records twice: "Case" as a
bare term was retired in Session #12 in favor of two distinct concepts it turned out to
describe (Case History and the broader Case Engine); the same pattern repeated in Session #13
with "Prescription Engine" splitting into Prescription v1 and Prescription Lifecycle. Evidence
and Clinical Analytics is a third instance of the same recurring lesson: an early, single,
underspecified name usually turns out to describe two related-but-distinct concepts once real
implementation pressure arrives, and splitting is the correct move, not a failure to agree on
one name.

## Consequences

- Any future implementation of Clinical Analytics gets reproducibility for free, not as a
  separate feature to build: because its only permitted input is immutable Evidence, the same
  query against the same set of Evidence records is guaranteed to return the same result no
  matter when it's run or how many times `diagnosticEngine.js` has changed in between. This
  should be treated as a correctness property worth testing directly (e.g. "aggregate stats
  before and after a weight change to unrelated confluences must be identical") once Clinical
  Analytics is actually implemented, not just asserted here.
- Closes `CURRENT_STATE.md`'s three-session-old deferred item. `CURRENT_STATE.md`, `ROADMAP.md`,
  and `DOMAIN_MODEL.md` are updated in the same pass as this ADR to reflect the resolution
  consistently, per explicit instruction, rather than leaving this ADR as the only place the
  decision is recorded.
- Unblocks, but does not itself perform, the next two implementation-facing ADRs a prior design
  review (this same conversation thread) identified: one for Confluence Basis (the Diagnose-side
  enrichment — Roadmap's "Evidence" entry, Phase 1–2) and one for the Clinical Analytics
  aggregation layer itself (Phase 3). Both should reference this ADR for their naming rather than
  re-litigate it.
- `ROADMAP.md`'s existing dependency diagram showed `Clinical Analytics` hanging beneath
  `Prescription Lifecycle`, an unvalidated dependency this ADR does not support — corrected via a
  Session #16 note in that document following its own established correction pattern (see the
  Session #10/#12/#13 corrections already present there), rather than by silently redrawing the
  diagram.
- Evidence's dependency on Prescription v1 inherits `EI-001`'s open problem: Prescription v1 is
  implemented but not currently reachable from the running application. Evidence cannot be
  meaningfully built — even once its own design work is done — until that regression is either
  remediated or explicitly worked around. This ADR does not resolve `EI-001`; it depends on it
  being resolved first.

## Alternatives Considered

- **Pick one name, retire the other.** Considered and rejected. Doing so would have discarded a
  real distinction between "one case" and "many cases" that exists in both source documents once
  actually compared, in favor of an arbitrary choice — the opposite of what "Reality Over Theory"
  asks for. It would also have required either inventing a new name for whichever concept lost
  (per-record explainability still needs *some* name if "Evidence" is retired) or silently
  collapsing two questions ("what happened in this case" vs. "what have we learned overall")
  into one capability, which is a worse design than keeping them separate.
- **Defer the decision again, pending implementation.** Rejected — this would have been the
  fourth session to defer it, and the design review that triggered this ADR demonstrated the
  ambiguity was actively blocking scoping decisions (how many ADRs, what a Backtest trade record
  should persist), not merely a documentation tidiness issue.

## Open Questions / Future Considerations

1. Should Journal entries for real (non-backtest) trades become Evidence records too, once
   Prescription's integration is restored, or does Evidence remain Backtest-only for the
   foreseeable future? Not decided here — listed as a Future Consumer above, not a commitment.
2. Does Clinical Analytics require Case Lifecycle or Case Engine as a dependency, the way an
   earlier (undisproven) Roadmap assumption suggested for Prescription Lifecycle? Not tested.
   Per this Roadmap's standing discipline, this should not be assumed true until a real
   implementation attempt validates or disproves it, the same way Prescription v1's assumed
   Case/Identity dependency was tested and found false in Session #13.
3. Should `Trader Decision` — reserved in the pipeline naming, genuinely unbuilt, no UI, no
   validated need — be part of the Evidence record's shape when it's eventually implemented, or
   does Evidence only need Diagnosis/Prescription/Basis/Outcome? Not decided; raised so the
   eventual Confluence Basis / Evidence implementation ADR doesn't silently narrow this without
   noting the gap.
4. Minimum-sample-size gating for Clinical Analytics' combination statistics (flagged in the
   design review that triggered this ADR: an 81%-win-rate combination shown with an
   n of 3 would be actively misleading) is a real design constraint for the future
   implementation ADR, not resolved here.
