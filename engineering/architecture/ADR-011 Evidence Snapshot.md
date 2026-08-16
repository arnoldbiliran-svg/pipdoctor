# ADR-011: Evidence Snapshot

**Status:** Proposed — Engineering Session #21, refined Session #22 (`indicatorsComputed`, added
during implementation review to resolve a real null-ambiguity found in the original draft — see
Schema Evolution, below). Establishes the evidence-preservation foundation `ADR-008` (Evidence
and Clinical Analytics) named but did not itself build. Does not implement Clinical Analytics,
historical probability, calibration, or any statistical computation — those remain future,
separately-decided packages this ADR only makes possible.

## Context

`ADR-008` established that PipDoctor's pipeline should include an immutable per-case Evidence
layer beneath a future aggregate Clinical Analytics layer, but left Evidence's actual shape,
storage location, and producer undecided. Phase 0 investigation (this session, against `a8056d2`)
found that PipDoctor today freezes a Diagnosis's *conclusions* correctly — `bias`/`confidence`/
`stars`/`action`/`riskLevel` are captured once at logging time and never subsequently touched,
confirmed by direct inspection: exactly two call sites for `updateEntry` exist anywhere in the
codebase, both outcome-only — but does not preserve the *evidence* that produced those
conclusions. `buildLivePair.js` computes real values (EMA levels, Fibonacci level,
support/resistance, MACD/RSI/engulfing direction, and a fired chart pattern's full descriptor)
purely to set a boolean `active` flag per confluence, then discards them. Only active
confluences' `label` strings — not `key`, not `points`, and none of the inactive set — reach a
Journal Entry.

This matters beyond simple data hygiene. `ADR-003` already states, in its own text, that
*"confidence isn't a pure, trend-independent probability"* — PipDoctor's product philosophy has
never claimed today's `confidence` is a calibrated probability, and this ADR does not change
that. But validating that distinction, or ever answering *"among historically comparable setups,
how often did a favorable outcome occur"* — the guiding long-term question — requires that
comparable setups' full evidence actually survive long enough to be compared. Today it doesn't.

## Decision

Introduce **Evidence Snapshot** as an independent domain concept, defined and built entirely
separately from where it's stored:

> An Evidence Snapshot is the immutable record of everything PipDoctor's diagnostic process
> actually observed and computed at the moment a specific Diagnosis was produced — including
> what did and did not contribute to that Diagnosis's confidence — captured independently of
> which producer requested the Diagnosis.

Implemented as a pure builder function, `buildEvidenceSnapshot(pair)`, in a new standalone
module — `src/lib/evidenceSnapshot.js` — with no knowledge of React, Journal, `localStorage`,
UI, Case History, or Backtester persistence, mirroring the existing `opportunitySignature.js`
precedent exactly (pure input → frozen output, zero side effects, zero framework coupling).

**Evidence Snapshot and Diagnosis are parallel products of the same input state, not a
pipeline.** `diagnose(pair)` is not modified to accept or produce an Evidence Snapshot. A caller
computes `const evidence = buildEvidenceSnapshot(pair)` and `const diagnosis = diagnose(pair)`
independently, from the same `pair`. `diagnosticEngine.js` is untouched by this ADR.

**Journal Entry becomes one consumer of Evidence Snapshot, not its definition.** At logging time,
`App.jsx`'s `handleLog` embeds the builder's output as a new field on the Journal Entry object it
already constructs. The Backtester is not wired in by this ADR, but the builder's
producer-independence must be verified before this ADR is considered implemented — specifically,
that `buildEvidenceSnapshot(pair)` could be called unmodified from inside `backtest.js`'s
existing loop.

**`buildEvidenceSnapshot(pair)` uses an explicit allow-list of fields, not a copy of `pair`.**
The builder must name, one at a time, exactly which properties of `pair` it reads and places into
the snapshot. It must never spread, clone, or otherwise implicitly forward the whole `pair`
object or any of its sub-objects wholesale. This is a deliberate constraint, not an
implementation detail: `pair` is a live, evolving object shaped by whatever `buildLivePair.js`
or `pairs.js` currently produce, and an implicit copy would silently capture *whatever happens to
exist on `pair`* — including future, unrelated fields added for entirely different reasons — as
if it had explicit architectural meaning as Evidence. An allow-list makes every field's presence
in a snapshot a deliberate, reviewable decision, consistent with this ADR's own definition of
Evidence as data with "explicit architectural meaning," not merely data that happened to be
reachable.

## The Five-Stage Domain Boundary

This ADR formalizes a distinction that existed informally before now, made explicit because
Evidence Snapshot's entire justification depends on it:

```
Evidence → Diagnosis → Prescription → Trader Decision → Outcome
```

- **Evidence** — what the diagnostic process *observed and computed*. Machine-generated,
  pre-conclusion. This ADR's subject.
- **Diagnosis** — what the system *concluded* from that evidence (`bias`/`confidence`/`stars`/
  `action`/`riskLevel`). Already correctly captured today; unchanged, not duplicated inside
  Evidence Snapshot.
- **Prescription** — proposed trade parameters derived from Diagnosis. Implemented (`ADR-007`),
  currently unreachable from the running application (`EI-001`). Out of scope here regardless of
  that incident's status.
- **Trader Decision** — what the human actually decided. No field, no UI exists today; genuinely
  absent, not deferred-and-hidden.
- **Outcome** — what the market subsequently did. Already correctly implemented
  (`checkOutcome.js`), already the one thing legitimately allowed to change after logging, since
  it describes a real event that hasn't happened yet at logging time.

Evidence and Outcome sit at opposite ends of this chain for a specific, load-bearing reason (see
"No Look-Ahead" below): one is fixed at the moment of observation; the other is fixed only once
the market resolves the opportunity, which is necessarily later.

## What Evidence Snapshot Contains

**Preserved now — already computed by `buildLivePair.js`, no new calculation introduced, each
named explicitly in the builder's allow-list:**
- The complete confluence list: `key`, `label`, `points`, `active` — for every confluence, active
  *and* inactive. Inactive evidence is still evidence; its absence from a snapshot must never be
  misreadable as "not evaluated."
- Confluence basis, where currently computed: EMA20/EMA50 values, Fibonacci level,
  support/resistance prices, MACD cross direction, RSI divergence direction, engulfing direction,
  and (Session #22) `indicatorsComputed` — a single shared marker disambiguating whether
  `macdCross`/`rsiDivergence`/`engulfDirection`'s `null` means "evaluated, no signal" or "not
  evaluated by this producer." See Schema Evolution, below, for the full rationale.
- The raw inputs behind `riskLevel`: `newsRisk`, `distanceToKeyLevelPips`.
- A fired pattern's descriptor, when `detectPattern()` returns one: `type`, `direction`,
  `status`, `neckline`. Represented as a scalar — `patternDetected: {...} | null` — not a
  collection, since `detectPattern()` genuinely returns only one candidate today; representing it
  as an array would misstate richness that doesn't exist.

**Explicitly deferred, not built now:**
- Raw pattern swing-point geometry (the coordinate array behind a fired pattern) — no validated
  consumer.
- Multiple simultaneous pattern detection — `detectPattern()` is not modified by this ADR; it
  continues to select one candidate.
- Any candlestick pattern beyond the six already implemented (engulfing; Double Top/Bottom; Head
  & Shoulders/Inverse; three Triangle variants). Doji, Hammer, Morning/Evening Star, Harami, and
  the rest of the reference catalog are not added.

**Not Evidence at all, by the boundary above — never enters this structure, and never reachable
via the allow-list regardless of what else `pair` may contain:**
- `bias`/`confidence`/`stars`/`action`/`riskLevel` — Diagnosis's conclusions, not its inputs.
- Prescription's fields.
- Trader Decision, Lessons — human actions/reflection, not machine observation.
- Outcome fields — describe a future event relative to the snapshot's own moment.
- A snapshot-level timestamp — the producer already owns one (Journal's `loggedAt`; a Backtest
  trade's own bar time); a second, independent timestamp risks silently disagreeing with it.
- Anything else `pair` happens to carry that isn't named above — the allow-list, not "whatever
  exists," defines the boundary.

## Immutability

Two mechanisms, addressing two different failure modes rather than one mechanism doing double
duty:

1. **The Evidence Snapshot object is deep-frozen at creation**, inside `buildEvidenceSnapshot()`
   itself — recursively, since `Object.freeze` is shallow and the confluence list is an array of
   objects. This is a genuine, structural, language-level guarantee, following the one existing
   precedent in this codebase (`opportunitySignature.js`), extended to actually cover nested
   data.
2. **`useJournal.js`'s generic `updateEntry(id, patch)` is replaced with a narrow, purpose-built
   `recordOutcome(id, { outcome, closePrice, closedAt })`.** The current two call sites already
   only ever pass these three fields — this change removes the *possibility* of passing anything
   else, rather than relying on every future caller remembering not to. The API's own signature
   communicates the domain rule instead of depending on caller discipline.

**The resulting invariant, stated as a rule:** *After creation, a Journal Entry's diagnosis-time
information and its Evidence Snapshot are immutable. Only `recordOutcome` may subsequently
modify an entry, and only outcome-related fields.*

## No Look-Ahead: Evidence Describes a Moment, Not a Market

A principle worth stating explicitly, not left implicit: **PipDoctor must preserve what it knew,
not what is later learned about the market.** Once an Evidence Snapshot is created, no subsequent
price action, news resolution, or outcome may ever modify it — that information belongs to
Outcome, a separate, later-arriving record describing a separate, later moment. Violating this —
letting a snapshot silently absorb information from after its own creation — would make any
future historical comparison meaningless, since a "historical" evidence set contaminated with
hindsight isn't actually historical. This is the same discipline `checkOutcome.js` already
correctly practices today (comparing against the *logged* entry/stop/target, never recomputing
them) — this ADR extends that same discipline to Evidence rather than introducing a new one.

## Schema Evolution

Evidence Snapshots are immutable once written and PipDoctor's diagnostic process will continue to
evolve. A snapshot written today and one written after a future version adds new observed fields
will have genuinely different shapes — an older snapshot cannot be retroactively enriched, and
must not be. **Any future consumer, including Clinical Analytics, must treat a missing field in
an older snapshot as "not captured by that version," never as "evidence of absence."**
Conflating the two would introduce a real form of survivorship/version bias into any future
statistical work — a field silently defaulting to "false" or "zero" because an old snapshot never
recorded it would systematically misrepresent that era's setups. This ADR does not build version
migration or a schema version marker — it establishes the principle so a future consumer is
designed against it from the start rather than discovering the hazard after data already exists.

**The precise meaning of `null` in a `basis`/`patternDetected` field, stated explicitly:**
`null` means the producer or version did not provide that evidence field. It must never be
interpreted as meaning the underlying condition was evaluated and found absent, or that the
value was checked and happened to be zero/false/none. These are different facts, and collapsing
them would corrupt any future comparison across snapshots. The concrete case where this matters
immediately — confirmed by real browser verification during implementation, not assumed in
advance: **Demo-mode pairs (`src/data/pairs.js`) do not compute EMA values, MACD cross direction,
RSI divergence direction, or engulfing direction — Evidence Snapshots built from them will have
`basis.ema20`, `basis.ema50`, `basis.macdCross`, `basis.rsiDivergence`, and
`basis.engulfDirection` all set to `null`.** This does not mean "no MACD cross was present" — it
means "Demo mode never computed one to observe." **`patternDetected` is the one exception** —
Demo mode runs the same `detectPattern()` function against its own generated candle history that
Live mode uses (`pairs.js`'s own comment: *"Real pattern detection against the generated candle
history, same function used in live mode — so demo mode isn't faking this either"*), so
`patternDetected` is genuinely populated in Demo-mode snapshots too. A future consumer must not
assume "Demo-sourced" and "field is null" are interchangeable across every field — the
null-vs-populated boundary runs per-field, not per-producer.

**`basis.indicatorsComputed` (added Session #22) — resolving a real ambiguity found after
implementation, not designed for in advance.** `macdCross`, `rsiDivergence`, and
`engulfDirection` are each produced by a detector function (`detectMacdCross`,
`detectRsiDivergence`, `recentEngulfing`) that returns `null` for two genuinely different
reasons: insufficient data to evaluate at all, or a real evaluation that found no qualifying
signal. Both were indistinguishable at the Evidence Snapshot boundary — the same failure mode
this ADR's null-semantics principle already names, just one level more subtle, since it occurs
within a single producer's output rather than across schema versions.

**Traced directly against both current producers before deciding how to fix this — this is a
single, producer-level fact, not three independent per-field evaluation states.** All three
fields are set together, unconditionally, in `buildLivePair.js`'s one `return` statement
(confirmed: no conditional path sets one without the others) — used by both the Live producer
(`useLiveMarketData.js`, a 200-candle fetch, comfortably clearing every detector's minimum data
requirement in practice) and the Backtester's own call pattern (`backtest.js`'s
`MIN_LOOKBACK = 60`, by that file's own comment already judged *"enough candles for EMA50 /
MACD(26,9) / ATR14 to be meaningful"*). Demo mode (`pairs.js`) never sets any of the three at
all — confirmed by direct grep, zero occurrences. Never a mixed state in either direction.

**Decision: one shared boolean, `basis.indicatorsComputed`, not three independent `{value,
evaluated}` pairs.** A per-field structure would have modeled three independent facts where only
one actually exists, adding structure the underlying reality doesn't have.
`indicatorsComputed` is computed via an explicit presence check
(`Object.prototype.hasOwnProperty.call(pair, "macdCross")` etc., all three required) — not
inferred from `ema20` or any other field used as a proxy, and not a new market calculation. It
preserves a fact PipDoctor's own code already knows structurally at the point `pair` is
constructed.

**The resulting three states, explicit:**

```
indicatorsComputed: true,  macdCross: "bullish" | "bearish"  ->  evaluated, signal found
indicatorsComputed: true,  macdCross: null                    ->  evaluated, no qualifying signal
indicatorsComputed: false, macdCross: null                    ->  not evaluated by this producer
```

Identical interpretation for `rsiDivergence` and `engulfDirection`. **Live and Backtest currently
evaluate the indicator family (`indicatorsComputed: true`); Demo currently does not
(`indicatorsComputed: false`).** The underlying scalar fields (`macdCross`/`rsiDivergence`/
`engulfDirection`) remain intentionally nullable — `indicatorsComputed` disambiguates their
`null`, it doesn't replace it. `indicatorsComputed` is part of this module's explicit allow-list,
named on both the read and write side, exactly like every other field in `basis`.

## Relationship to Case/Journal

Additive, not architecturally disruptive. `caseHistory.js`'s existing trend computation
(`latest.confidence - previous.confidence`, already treating Journal entries as reliable
point-in-time records) is unaffected — it doesn't read Evidence Snapshot and doesn't need to.
Journal Entry remains, as already documented (`ADR-002`, reaffirmed by `caseHistory.js`'s own
comments), the single source of truth for historical data; this ADR strengthens that role rather
than introducing a competing one.

## Relationship to Future Clinical Analytics

Unblocked, not implemented. `ADR-008`'s rule — *Clinical Analytics SHALL NEVER read Diagnosis or
Prescription directly, only immutable Evidence records* — remains exactly as written. This ADR
produces the first real Evidence records that rule would eventually govern. No aggregation, no
statistics, no Clinical Analytics code exists as a result of this ADR. A future **Derived
Historical View** — read-time only, following the exact pattern `caseHistory.js` already
established (*"not stored anywhere; derived, on demand, from the Journal"*) — is the anticipated
shape of the bridge between Journal Entries (Evidence Snapshot + Outcome present) and Clinical
Analytics, but is not built here.

## Relationship to Future Historical Probability / Calibration

Also unblocked, not implemented, and deliberately not approached. This ADR introduces no
`probability`, `winProbability`, `historicalProbability`, `calibratedConfidence`, `successRate`,
or any similarly-named field or computation. Today's `confidence` continues to mean exactly what
`ADR-003` already says it means — *"how strongly the current diagnostic rules support this
setup"* — and this ADR does not redefine, approximate, or gesture toward a different meaning for
it. Evidence Snapshot is the raw material a future *"among historically comparable Evidence
Snapshots, how often did the defined outcome occur"* computation would eventually need —
comparability requires faithfully preserved, uncontaminated bases to compare — but this ADR stops
at preservation. Calibration (*"when PipDoctor says 60%, how often do comparable 60%-confidence
setups actually succeed"*) is a distinct, later, separately-decided capability, not a consequence
of this one.

## The Broader Architecture This Fits Into

```
Market Data
    │
    ├──────────────┬──────────────┐
    ▼              ▼
Evidence Extraction        Diagnosis
    │                          │
    ▼                          ▼
Evidence Snapshot      Diagnosis Conclusion
    │                          │
    └──────────────┬───────────┘
                   ▼
             Journal Entry
                   │
                   ▼
                Outcome
                   │
                   ▼
        Derived Historical View        ← read-time, not stored (this ADR: not built)
                   │
                   ▼
        Future Clinical Analytics       ← not built
                   │
                   ▼
     Future Calibration / Historical Probability   ← not built
```

Evidence Extraction and Diagnosis are drawn as parallel branches from the same Market Data, not a
sequential chain — reflecting that `diagnose()` is not modified to consume an Evidence Snapshot
in this increment.

## Alternatives Considered

- **A wholly separate Evidence store, independent of Journal Entry's persistence.** Rejected —
  Journal Entry is already the documented single source of truth; a parallel store would either
  duplicate or race it, and nothing in the current architecture (or Case History's own precedent)
  suggests introducing a second historical persistence mechanism.
- **Define Evidence Snapshot's shape as part of Journal Entry's own schema**, rather than a
  standalone module Journal Entry merely consumes. Rejected — this was the original framing this
  ADR's own review process corrected; it would silently couple Evidence's definition to one
  specific producer, undermining the explicit goal of Backtester eventually reusing the identical
  builder unmodified.
- **Build `buildEvidenceSnapshot` by spreading or cloning `pair` wholesale**, deriving the
  snapshot's shape implicitly from whatever `pair` currently contains. Rejected — this was raised
  and corrected during architecture review specifically: an implicit copy would silently capture
  any future, unrelated field added to `pair` as if it had architectural meaning as Evidence,
  defeating the "not a miscellaneous dumping ground" goal this ADR is built around. An explicit,
  named allow-list is required instead.
- **Build the multi-pattern-family abstraction now**, since Phase 0 found the current
  `detectPattern()` architecture can't support it. Rejected — no validated consumer needs it yet;
  recorded as a named future architectural consideration instead, not built speculatively.
- **Rely on `updateEntry` restriction alone, without deep-freezing.** Rejected as insufficient on
  its own — protects only callers going through that function, not a held reference to the
  object itself. Rely on deep-freeze alone, without narrowing the API. Also rejected as
  insufficient alone — a frozen-object mutation attempt fails silently in non-strict contexts and
  doesn't communicate the domain rule at the call site the way a narrow function signature does.
  Decided to use both, deliberately, for the different guarantees each provides.

## What This ADR Does NOT Implement

Explicit, per instruction: `diagnosticEngine.js` is not modified. Confluence weights and
confidence calculation are unchanged. No machine learning, statistical probability, calibration,
or Clinical Analytics code is introduced. `detectPattern()` is not modified. No candlestick
pattern beyond the existing six is added. Case History is not redesigned. `EI-001` is not
resolved as part of this work — Prescription remains unreachable from the running application
regardless of this ADR's outcome. The Backtester is not wired into persistence. No code is
written or committed as a consequence of this ADR document itself.

## Open Questions / Future Considerations

1. **`detectPattern()` selects a single winning pattern rather than returning every match
   found.** Confirmed during Phase 0 (`chartPatterns.js:141-143`, *"returns the single most
   recently formed pattern... or null"*). A future architecture may need to preserve multiple
   simultaneous pattern candidates, not just the winner — but only once a validated analytical
   reason for needing that exists. Not solved here.
2. **Where exactly should `evidenceSnapshot` nest within Journal Entry's object shape**, and does
   `JournalPanel.jsx` need any changes to accommodate it even though nothing about it is
   displayed yet? Left to the implementation plan, not decided architecturally here.
3. **Should the sanity check confirming Backtester-compatibility be a real, once-run manual
   verification, or a lightweight automated check** (given this repository has no test
   framework, per prior Phase 0 findings)? Left to the implementation plan.
4. **`DOMAIN_MODEL.md`'s Journal Entry section currently states it is "not itself canonical or
   immutable the way Identity or Signature are."** This ADR changes that claim's accuracy for
   everything except outcome fields. Whether to revise that document's wording as part of this
   package's documentation pass, or treat it as a narrowly separate correction, is not decided
   here.
