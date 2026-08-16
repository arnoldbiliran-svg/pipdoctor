# PipDoctor Session History

**Version:** 1.0  
**Status:** Living Historical Record

---

# Purpose

This document records the major engineering milestones that shaped PipDoctor.

Unlike `CHANGELOG.md`, which records code changes, this document explains **how the architecture and engineering philosophy evolved over time**.

It exists to preserve the reasoning behind significant decisions so that future engineers understand not only *what* the platform is today, but *why* it became that way.

---

# Origins

PipDoctor began as a trading application intended to help traders evaluate market opportunities.

Very early in the project, however, it became clear that the long-term vision extended beyond displaying market information or generating signals.

The objective evolved into building a **clinical decision-support platform for traders**.

From that point onward, the project adopted a clinician metaphor:

- Markets became patients.
- Opportunities became clinical cases.
- Diagnosis became the interpretation of market evidence.
- Future prescriptions would guide trading decisions rather than generate automatic signals.

This conceptual shift influenced every major architectural decision that followed.

---

# From Features to Capabilities

Early development naturally focused on visible application features.

As the project matured, the engineering process shifted toward identifying and validating **capabilities** instead.

Rather than asking:

> "What feature should we build next?"

development began asking:

> "What capability has earned its place in the platform?"

This transition encouraged smaller, more focused changes that strengthened the architecture without introducing unnecessary complexity.

---

# Engineering Operating System (EOS)

As the project grew, a repeatable engineering workflow became necessary.

This led to the creation of the **Engineering Operating System (EOS) v1.0**.

EOS established a consistent lifecycle for every engineering session:

1. Capability Review
2. Validation
3. Implementation Planning
4. Implementation
5. Local Validation
6. Engineering Review
7. Sprint Closeout

The purpose of EOS is not to increase process.

Its purpose is to improve engineering decisions.

One of its guiding ideas is:

> *Implementation is the consequence of validated architectural reasoning.*

---

# Opportunity Identity

Engineering Session #07 introduced the first new domain module independent of the application's existing behavior.

Opportunity Identity answers one question:

> **"What opportunity is this?"**

Its canonical representation is:

```text
PAIR:BIAS

Example:

EURUSD:BULLISH
```

This introduced a stable identifier that future capabilities can depend upon without embedding business logic into application components.

The sprint also demonstrated that EOS could successfully guide a capability from architectural review through implementation and validation.

---

# Opportunity Signature

Engineering Session #08 introduced the concept of Opportunity Signature.

Unlike Opportunity Identity, Opportunity Signature was intentionally **not integrated into the application**.

Instead, it was introduced as a standalone domain module that answers:

> **"What does this opportunity currently look like?"**

Its responsibility is intentionally narrow.

It provides a deterministic snapshot of:

- diagnostic bias
- active evidence (canonical confluence keys)

without introducing comparison, similarity, lifecycle, persistence, or Case management.

One of the most significant outcomes of Session #08 was the decision **not** to modify `App.jsx`.

Validation demonstrated that no existing capability required Opportunity Signature yet.

This reinforced an important architectural principle:

> **Creation and integration are separate engineering decisions.**

A domain concept may exist before the application depends upon it.

---

# Opportunity Similarity

Engineering Session #09 began with Opportunity Similarity as the next roadmap capability, and initially
proceeded through Validation, Implementation, and Local Validation — producing a working comparison
module that answered:

> **"How similar are these two opportunities?"**

In the course of building it, the session exposed a latent defect: Opportunity Signature's `bias` field
had never been canonicalized to uppercase, so two signatures describing the same real-world condition
would not have compared correctly. Because Signature had no consumer until this point, the defect had
caused no observed harm — but it would have produced silently incorrect similarity results had it gone
uncorrected. This was treated as a prerequisite refinement rather than a separate sprint, scoped narrowly
to canonicalizing `bias` and nothing else. A second, unrelated discrepancy — the Domain Model's documented
Confluence key examples no longer matching the keys actually defined in the data layer — was corrected at
the same time.

Before closing the sprint, the capability was brought back for architectural review. The question asked
was the same one that had governed Opportunity Signature in Session #08: has this concept earned its
implementation by serving a legitimate consumer? On inspection, the answer was no. Two findings drove
that conclusion:

1. **No existing application capability asked the question Similarity answered.** The application's
   actual unmet need — "Have I already logged this opportunity?" — turned out to already have a complete,
   deterministic answer through exact Opportunity Identity matching. No comparison capability was required
   to answer it at all.
2. **Similarity's own responsibility had never been validated.** "Are these identical?", "How similar are
   they?", and "How should they be classified?" are three distinct domain contracts. The implementation
   that had been built answered all three simultaneously — a sign that it had been designed from the shape
   of the roadmap rather than from an observed requirement.

Opportunity Similarity was reverted: the implementation was removed from the active codebase, and the
capability returned to Planned status in the Roadmap and Domain Model. This is recorded as a **successful
EOS outcome**, not a failed sprint. The purpose of Validation is to determine whether a capability should
proceed — including, correctly, determining that it should not proceed yet.

The review also reframed Opportunity Lookup. It had previously been described as a future consumer of
Opportunity Similarity. It is now understood more simply: Lookup answers "has this exact Opportunity
Identity already been logged?" on its own, without requiring comparison at all. Engineering Session #10
begins from that narrower, validated starting point. If Lookup's implementation surfaces a genuine need
for comparison beyond exact matching, Opportunity Similarity will have found its first real consumer, and
its contract can be designed from that observed requirement rather than anticipated ahead of time.

Two outcomes of Session #09 are worth naming explicitly:

> **Validating a new capability sometimes means validating an old one you assumed was already settled.**

Opportunity Signature was "complete" in the sense that its shape and behavior were documented and stable.
It was not, however, fully correct against its own documentation, because nothing had ever exercised the
part that was wrong. This is a reminder that "no consumer yet" is not the same as "proven correct."

> **Prefer the simplest domain concept that completely answers the current business question.**

Exact Identity matching fully answers the question the application actually has. Introducing a graded
comparison capability before that question was even asked would have expanded the solution beyond the
problem — precisely the speculative implementation EOS exists to prevent.

---

# Opportunity Lookup

Engineering Session #10 opened with the narrowest Capability Question the project had used to date:

> **"Can PipDoctor determine whether the current Opportunity Identity already exists within the Journal?"**

The scope was declared explicitly, before implementation began: not Similarity, not Case matching, not
Opportunity evolution. Exact Identity matching only.

The implementation validated that scoping decision directly. `findOpportunityMatches` required nothing
but Opportunity Identity and the Journal's existing `opportunityId` field — no Signature, no comparison
logic, no new persistence shape. It was integrated into `DiagnosisReport` as a passive indicator rather
than a gate on logging: the application now tells the trader when an opportunity has prior history,
without deciding on their behalf whether logging it again is a mistake.

This made Opportunity Lookup the first capability since Opportunity Identity itself (Session #07) to
reach application-level integration — and the first opportunity to directly test whether Opportunity
Similarity's deferral in Session #09 had been the right call. It was: Lookup's capability question was
fully answered by exact matching, with no residual need for graded comparison. Opportunity Similarity
remains Planned, exactly where Session #09 left it.

The session also surfaced a documentation defect independent of any single capability: `ROADMAP.md`'s
and `DOMAIN_MODEL.md`'s dependency diagrams depicted every capability as depending on the one immediately
before it in a single line. Opportunity Lookup's actual dependency — Identity alone — contradicted that
diagram. Both documents were corrected to show the real, branching dependency graph rather than the
order capabilities happened to be listed in.

> **A validated capability is also a fact about the roadmap, not just about itself.**

Opportunity Lookup didn't just answer its own capability question — it tested and corrected an assumption
the roadmap's own diagram had been quietly making since Session #07.

### Addendum: contract validated after the fact

Sprint Closeout for Session #10 happened before the return contract itself was ever explicitly argued
through — `findOpportunityMatches` returning the full match list, rather than a boolean or a single
record, was decided implicitly during Implementation Planning, not deliberated the way Opportunity
Similarity's candidate contracts had been.

A post-closeout review corrected that gap without changing any code. It confirmed two things: first, that
"exists," "count," and "which entries" are not competing domain rules the way Similarity's three
candidates were — they are projections of one operation, retrieving Journal history for an Opportunity
Identity — so no unvalidated design fork had actually been taken. Second, that the Journal's own model
makes multiplicity real: the same Opportunity Identity can be logged more than once, so a contract
returning a single matching entry would have been the less faithful shape, not the more conservative one.

The capability's responsibility statement was reworded accordingly, from an exact-match-shaped question
to a durable one: Opportunity Lookup retrieves the Journal history associated with an Opportunity
Identity. Today's mechanism — exact-match equality over `localStorage`-backed entries — is how that
responsibility is currently fulfilled, not what the responsibility is. See `DOMAIN_MODEL.md` for the full,
current definition.

> **A capability's contract deserves the same explicit validation as its existence.**

Session #09 asked whether Opportunity Similarity had earned implementation. Session #10 shipped
Opportunity Lookup without asking the equivalent question about its own return shape until afterward. The
answer held up under scrutiny, but it should have been asked before Sprint Closeout, not after.

---

# Engineering Session #11 — No Capability Selected

Every prior session recorded in this document ends with something built, something deferred, or something
corrected. Session #11 is the first to end with none of those.

It opened the way the strongest recent sessions had: a Phase 0 Capability Review conducted directly
against the repository, not against the Roadmap's descriptions of what each Planned item was supposed to
do. Every Planned capability was checked for evidence rather than assumed forward — Opportunity Similarity,
Case Engine, Case Lifecycle, Prescription Engine, and Clinical Analytics were each re-examined against the
current state of the code, not the last session's notes about them.

The review also inspected parts of the codebase no prior session had directly examined — `newsRisk.js`,
`checkOutcome.js`, `useLiveMarketData.js` — partly to check for a hidden gap the way Opportunity Signature
and the outcome-record duplication had once been hidden in plain sight, and partly to make sure "nothing
is ready" was a conclusion earned by looking, not an assumption reached by not looking hard enough. Both
turned out to already be mature and fully integrated. No new gap was found to match any Planned capability,
and no gap outside the Roadmap surfaced either — with one minor exception noted below.

The one real finding was not a capability: Opportunity Lookup's result is only surfaced on the Diagnose
tab, not within the Journal itself. That is a second-consumer opportunity for a capability that already
exists, not evidence for a new one. It is recorded here so it isn't lost, without being inflated into a
session of its own.

The formal outcome:

> **Status: ✅ No Capability Selected.**

This is treated as a successful application of EOS, on the same footing as Session #09's deferral of
Opportunity Similarity — the difference is that this time, *nothing at all* passed review, not even a
prerequisite refinement. The Roadmap's own framing makes this the expected outcome under enough scrutiny,
not an unusual one:

> **The Roadmap is not a queue of features waiting to be implemented. It is a catalogue of potential
> capabilities that must each earn their place through validation.**

Active development is intentionally paused following this session. Future work is expected to be driven
by one of three things, rather than by returning to this review on a schedule:

1. A genuine trading workflow that exposes a new unmet need.
2. Real usage of PipDoctor that reveals friction or missing behavior.
3. A refinement of the Product Vision that introduces a capability not yet represented in the domain.

Until one of those occurs, the correct engineering decision is to leave the architecture unchanged.

---

# Engineering Session #12 — Documentation Restored, Case History v1 Implemented

Session #12 opened differently from #09–#11: rather than a per-module Capability Review, it began with a
full-vision review — comparing `docs/PRODUCT_VISION.md` and `docs/NORTH_STAR.md` directly against the
implementation, independent of what the Roadmap already listed as Planned. This surfaced five gaps,
classified by category (Case/Case Lifecycle and Prescription-as-a-domain-module as Core Domain; Clinical
Analytics as Core Domain but correctly sequenced after Case; Confidence Scoring explainability as UX;
emotional-discipline features as a Future Enhancement not even on the Roadmap yet).

Before acting on any of them, a second finding demanded attention: every ADR (`ADR-001`–`ADR-005`) and
every Engineering Standard (`CODING_STANDARD.md`, `DOCUMENTATION_STANDARD.md`, `GIT_STANDARD.md`,
`UI_GUIDELINES.md`) was discovered to be empty — zero bytes. This wasn't treated as a reason to invent
architecture from scratch; each was reconstructed strictly from what the repository already demonstrated —
git history, module header comments, `src/index.css` tokens, actual commit messages — with an explicit
`Reconstruction note` on every file naming its source. Where the repository couldn't honestly answer a
question (no linter, no automated tests, no branching strategy, no versioning scheme actually practiced),
that was recorded as unresolved rather than papered over with generic engineering advice. `Responsibilities`
and `Current/Future Consumers` sections were added to all five ADRs afterward, specifically to make
dependency analysis — the kind Session #10 and #11 had already been doing informally — an explicit,
checkable part of every architectural record going forward.

That reconstruction surfaced a real tension worth stating plainly, not smoothing over: `ADR-002` documents
that the Journal, as implemented, is closer to the "historical ledger" the Product Vision explicitly says
PipDoctor is *not*, than to the evolving-Case model the Vision and North Star describe. This became the
throughline into the rest of the session.

## Testing the Roadmap's Own Assumption

`ROADMAP.md` stated, as an established fact, that Case Engine depends on Opportunity Identity, Signature,
and Similarity — a claim written before any Case implementation existed to test it against. This was
treated explicitly as an untested architectural hypothesis, not a settled dependency, and EOS Phase 1
Validation was scoped specifically to test it — the same discipline Session #10 applied when it found
Opportunity Lookup didn't actually need Signature, despite an earlier assumption that it might.

The validation question was narrowed carefully: does *Similarity specifically* belong in the first
increment, or was it inherited into the Roadmap from a different, later-stage version of Case (one that
spans *different* Opportunity Identities — e.g. treating a temporary bias flip as one continuing story)?
The unmet need identified in the Phase 0 vision review was narrower than that: seeing how a single,
*exact* Opportunity Identity's diagnostic state evolved across repeated logs. That need is fully answered
by grouping Journal entries sharing one Identity — which `findOpportunityMatches()` (Opportunity Lookup,
Session #10) already does. Comparing *different* Identities, Similarity's actual and only job, was never
required to answer it.

A second check, mirroring Session #09's finding that Similarity's own responsibility was underspecified
("are these identical," "how similar," "how classified" — three different contracts bundled as one): "Case
Engine" as described in the Roadmap was itself found to bundle three different things — a read-time
grouping over existing data, a new persisted entity, and a formal lifecycle state machine. Only the first
was needed to answer the validated question. The other two were not rejected, only correctly identified as
separate, later capabilities that haven't earned validation yet.

EOS Phase 2 Implementation Planning then found something Phase 1 hadn't fully surfaced: `caseHistory.js`
(the new module) didn't need to reimplement matching at all — `opportunityLookup.js`'s existing
`findOpportunityMatches()` already performs the exact grouping the new capability needed. This made the
actual increment smaller than even the validated scope suggested: a thin summarization layer over two
already-existing, already-integrated modules (`opportunityIdentity.js`, `opportunityLookup.js`) plus the
Journal's existing trust filter (`journalTrust.js`).

Three refinements were made to the plan before implementation: the module was named `caseHistory.js`
rather than `caseEngine.js`, matching the project's noun-phrase domain-module naming convention rather
than implying a larger orchestration layer than what was actually built; the `trend` field was changed to
compare the latest observation against the immediately previous one, rather than against the first-ever
observation, so a recent reversal isn't masked by historical averaging; and the `status` vocabulary was
changed from a market-behavior framing to one describing PipDoctor's own state of knowledge (`new`,
`tracking`, `resolved`).

## Result

**Status: ✅ Case History v1 implemented and integrated.**

`src/lib/caseHistory.js` was added, depending only on Opportunity Identity and the existing Journal — not
Signature, not Similarity, confirming the validation finding. It was integrated into `App.jsx` and
`DiagnosisReport.jsx`, extending Opportunity Lookup's existing passive indicator (Session #10) with a
confidence trend, rather than opening a new UI surface. The `status` field is computed and available on
the returned object but was deliberately not surfaced in the UI — no consumer for it exists yet, the same
`Creation ≠ Integration` discipline Opportunity Signature followed back in Session #08.

`ROADMAP.md` was corrected to split what it had called "Case Engine" into two entries: Case History v1
(complete, depending only on Identity and the Journal) and the broader Case Engine capability
(cross-Identity continuity, still Planned, still potentially dependent on Opportunity Similarity — that
part of the original claim was not disproven, only correctly rescoped to a capability that hasn't been
built yet).

`ADR-006 Case History.md` records the full decision, including the same `Responsibilities` and
`Current/Future Consumers` structure established earlier in this session for `ADR-001`–`ADR-005`.

Left explicitly for a future session, not acted on here: `engineering/architecture/{COMPONENTS,DATA_FLOW,
DOMAIN_MODEL}.md` and `engineering/releases/*.md` remain empty. Reconstructing these was judged out of
scope for this session — they weren't blocking the Case decision, and deserve their own dedicated pass
rather than being rushed alongside an implementation session.

---

# Engineering Session #13 — The Prescription Domain

Session #13 began as something much narrower: manual validation after Session #12 surfaced what looked
like a missing capability — "the Suggested Action isn't preserved in the Journal." Testing that claim
against the actual code, rather than accepting it, found it wasn't quite accurate: `diagnosis.action` had
been written into every Journal entry all along. The real, validated gaps were narrower and more specific
— it was never surfaced in the Journal UI, it was free prose rather than a structured category, and most
significantly, `deriveAction()` had no risk-override path at all: a high-confidence setup always returned
the same recommendation regardless of `riskLevel`, even with a major news release imminent.

Working through the fix for these three gaps grew into something larger, entirely through design
conversation rather than any single decision: `ADR-004`, written the prior session, had already concluded
independently that the recommendation text conceptually belonged to Prescription, not Diagnose. What began
as "structure the Recommendation" became, through several rounds of refinement, the recognition of
**Prescription** as a first-class domain object — Recommendation answers "whether to act," Prescription
answers "how to act," and a Prescription is the complete treatment plan: Entry, Stop, Target, together
with the recommendation category, its risk flag, reasoning, and display styling.

A six-stage clinical pipeline emerged from this discussion, not invented so much as named: Symptoms →
Diagnosis → Prescription → Trader Decision → Outcome → Evidence. Four of the six already existed in some
form before this session (Symptoms as the unnamed confluence array, Diagnosis, and Outcome). Prescription
is the piece this session built; Trader Decision was reserved in the data model but deliberately not wired
into any UI, following the same discipline Signature and Case History's own deferred fields already
established.

EOS Phase 1 Validation tested the Roadmap's implicit assumption that a Prescription capability would need
Case Lifecycle or Opportunity Identity, and found it did not hold — Prescription v1 depends only on live
Diagnosis output. A stronger design boundary was drawn than originally planned: Position Size and Risk:Reward
were kept entirely outside Prescription, on the reasoning that Entry/Stop/Target describe the market
opportunity while Position Size describes the trader's capital — the same setup, logged from a $500 account
or a $25,000 account, should produce an identical Prescription. This was verified directly, not assumed:
`calcRR` is a pure, lossless function of `entry`/`stop`/`target` alone, while `calcPositionSize` structurally
requires trader-supplied capital inputs that cannot be recovered from Prescription's fields under any
circumstance.

One architectural principle was singled out for explicit treatment, at the requester's insistence, because
it governs everything downstream: a Prescription is immutable once logged. Historical Prescriptions must
never be recomputed when diagnostic algorithms evolve — the future Evidence Engine must always evaluate
what PipDoctor actually prescribed at the time, never what the current version would prescribe today. This
is the same principle Opportunity Signature already established for its own frozen snapshot, extended
explicitly to Prescription and stated as the reason Evidence must be a retrospective analytical layer,
built only from immutable historical records, rather than part of the real-time diagnostic pipeline itself.

`ADR-007 (The Prescription Domain)` was drafted as `Status: Proposed`, refined across several rounds (a
Recommendation-vs-Prescription distinction, an explanation of why Evidence is deliberately the pipeline's
last stage), and promoted to `Accepted` only once no further architectural concerns remained — the same
two-stage ADR lifecycle Case History's own reconstruction established as a pattern worth reusing.

EOS Phase 2 Implementation Planning then found the increment was smaller even than the validated scope
suggested: no shared helper module was needed at all, and the position-sizing math already had a direct
header comment — "Position sizing helper for the Prescription panel" — that had been sitting in the
codebase the whole time, unread until this session.

**Result: Prescription v1 implemented and integrated.** `src/lib/prescription.js` — `buildPrescription
(diagnosis)`, a pure function with zero dependency on Identity, Case History, or Similarity — was added,
verified via 13 direct assertions covering every recommendation category, the risk-flag/category
independence, and specifically the case that mattered architecturally: a Bearish, high-confidence setup
renders `rx-enter` (green), confirming color tracks recommendation quality, not market direction. Integrated
into `App.jsx` and `JournalPanel.jsx`, closing the gap this session started from. `ROADMAP.md`'s
"Prescription Engine" entry was split into **Prescription v1 (Implemented)** and the broader **Prescription
Lifecycle (Planned)** — the same split pattern Case Engine received in Session #12. `ADR-004` received a
follow-up note rather than a rewrite: it continues to accurately describe the still-unbuilt lifecycle
capability; Prescription v1 needed its own ADR because it is a different, now-real capability.

Deliberately deferred, named rather than silently decided: migrating `entry`/`stop`/`target` out of their
existing top-level Journal Entry fields into the new `prescription` object. This is architectural alignment
with `ADR-007`'s full definition, not a dependency of the validated capability — real consumers
(`checkOutcome.js`, `JournalPanel.jsx`) already read those fields at the top level, and moving them is a
scoped migration for its own future increment. Prescription v1 keeps the domain's final name from day one
regardless of this deferral, rather than being named provisionally and renamed later — the same instinct
that kept "Case History" honestly scoped rather than calling a validated slice "Case Engine" prematurely,
applied in the opposite direction this time: name it correctly now, migrate the remaining fields later.

---

# Engineering Session #14 — FX Instrument Expansion and the Live/Demo Pipeline Separation

Session #14 opened as a straightforward scope expansion: broaden PipDoctor's supported FX pairs from 4 to
16, to reduce how often testing had to wait for a suitable setup to appear. EOS Phase 0 found the
repository already had everything needed for this to be nearly free — every consumer of the pair list
(`buildLivePair.js`, `newsRisk.js`, the pair selector, `useLiveMarketData.js`) already generalized to an
arbitrary pair list, verified directly rather than assumed. The one real finding: `pairMeta` (Live-mode
configuration) and `pairs` (Demo mode's hand-authored scenarios) were different *kinds* of things sharing
one file, not two views of the same dataset — expanding one without the other was a legitimate, validated
scope decision, not an oversight, but it did leave the file's internal organization looking less honest
than before.

Phase 4 validation of that expansion found a real regression: selecting any of the newly-added pairs
crashed the application (`Cannot read properties of undefined (reading 'confluences')`). Investigated
before any fix was proposed, per instruction: the exact data flow was traced line by line, not guessed at.
Root cause: `pair = live ? liveData[selectedId] ?? mockPair : mockPair` had always treated `mockPair` as an
implicit, undocumented loading-state placeholder — an assumption that only ever held because `pairMeta` and
`mockPairs` had stayed in lockstep until this session's own change broke it. `StatusBanner.jsx`'s existing
`usingFallback` messaging ("Showing demo data for this pair instead") turned out to be a real, if
incomplete, acknowledgment that this coupling already existed and had a cost — even for the original four
pairs, a slow or failed live fetch could silently show a fully-rendered diagnosis computed from demo
fixtures, with only a small banner as the tell.

Rather than patch around the crash with defensive null checks, the underlying coupling was removed
entirely: Live mode's `pair` now comes exclusively from `liveData`, never from `mockPairs`, under any
condition. The entire diagnostic board renders only once a real `pair` exists — no downstream component
needed any null-awareness added to it, because the null-safety boundary lives in exactly one place in
`App.jsx`. `StatusBanner.jsx` was rewritten to a plain three-state model: Loading, Error, Available,
replacing the old fallback messaging since that behavior no longer exists. Verified directly, not assumed:
a deliberately broken build confirmed `start-pipdoctor`-equivalent logic (at the time, still raw `npm run
build`) correctly blocks; separately, the specific scenario of switching between two live pairs was traced
to confirm no code path could ever display a previously-selected pair's stale diagnosis, since `pair` has
no independent state and is recomputed fresh from `selectedId` on every render.

One genuine finding was surfaced and deliberately not fixed: `useLiveMarketData.js`'s `error` state is
shared, not keyed per-pair, and a cache-hit early return can skip clearing it — meaning a stale error
message from one pair's failed fetch can outlive it and appear superimposed over a different, validly
rendering pair. A presentation issue, not a data-correctness one, but real. Recorded and deferred as its own
future increment, per explicit instruction to keep EOS discipline intact rather than fold a
verification-time finding into the work that found it — the same discipline this project applied to the
JPY-check triplication (`ADR-005`) and the Journal Entry domain-concept gap, both flagged repeatedly across
many sessions without being silently patched in passing.

**Result: FX Instrument Expansion and Live/Demo Pipeline Separation both implemented.** No ADR was written
for either — the pair expansion is a scope/configuration change, and the pipeline separation is an
implementation correction, not a new domain concept. This leaves Demo mode genuinely isolated for the first
time, which was noted, not acted on, as a deliberate first step toward Demo's longer-term evolution into a
Scenario Simulator.

---

# Engineering Session #15 — The PipDoctor Developer Toolkit (PDT)

Session #15 introduced this project's first capability that isn't a product or domain concept at all: a
developer workflow toolkit. EOS Phase 0 review, conducted the same way as every capability before it,
surfaced something far larger than the toolkit itself — an entire second documentation set, `docs/00`–`19`
plus a frozen "Engineering Handbook v1.0" (docx/pdf), that had never been read in any prior session of this
project. Two concrete contradictions confirmed it was genuinely stale, not merely old: `docs/
10-Repository-Guidelines.md` states no Git repository has been set up, and `docs/16-Troubleshooting.md`
documents the demo-data-fallback behavior Session #14 had just deliberately removed. The Engineering
Handbook explicitly calls itself "the authoritative engineering reference" while its own metadata states it
was published after Session #08 — six sessions and several accepted ADRs out of date, a caution rather than
a resource.

Per explicit instruction, this finding was recorded as an observation, not reconciled or rewritten in this
session — `engineering/` remains authoritative, `docs/` is historical material requiring its own future
review, and this project's own repeated pattern (defer rather than silently fix a finding made during a
different capability's work) applied here too, at documentation scale rather than code scale.

EOS Phase 1 Validation tested each of the five originally-proposed commands against what already existed,
rather than assuming all five needed new tooling, and found two (`start-pipdoctor`, `build-pipdoctor`)
would have been pure duplication of existing `npm` scripts. Clarification narrowed and reshaped the actual
scope: `start-pipdoctor` was not meant as a thin wrapper at all, but as the canonical engineering entry
point — validation, dependency and environment checks, a production build, and only then the dev server,
deliberately favoring engineering consistency over startup speed while the project continues evolving
quickly. Phase 2 Implementation Planning proposed a shared helper module to avoid duplicating environment
and git checks across three commands; this was deliberately overruled in favor of "duplication first,
abstraction second" — three small, fully self-contained scripts under a flat `scripts/` directory, with an
explicit instruction to extract a shared helper only once real duplication pain is demonstrated, not
before.

**Result: PDT implemented — `start-pipdoctor`, `verify-pipdoctor`, `status-pipdoctor`, all under
`scripts/`.** Verified directly rather than assumed, including the one behavior that mattered most
architecturally: a deliberately broken build was introduced, and `start-pipdoctor` was confirmed to exit
before ever reaching `npm run dev` — the core design commitment this capability exists to deliver, not just
described. Classified explicitly as engineering infrastructure, not a product capability — no ADR, no
Roadmap entry, documented instead as a short entry in `engineering/standards/GIT_STANDARD.md`, at the
requester's direction that the toolkit "live alongside our Engineering Standards as supporting tooling"
rather than beside the product's domain concepts.

A related but separate initiative was proposed and explicitly deferred in the same conversation: a
"PipDoctor Knowledge Base," on reflection split into two genuinely different projects — an **Engineering
Knowledge Base** (internal, inside this repository, EOS-governed, effectively an index sitting above
`docs/`, `engineering/`, and `scripts/` rather than new content) and a **PipDoctor Academy** (external,
trader- and student-facing curriculum material — a User Guide, a Trading Manual, an Instructor Guide —
explicitly treated as a separate, non-engineering project, left for the requester to develop independently).
Neither was built in this session; both were scoped only, at the requester's explicit direction to keep
engineering and publishing work separate.

---

# Engineering Session #16 — Evidence and Clinical Analytics: A Layered Resolution

Session #16 opened as a design review for a proposed "Explainable Decision Engine" — per-signal
reasoning attached to every Diagnosis, plus Backtester-side aggregation to measure which
confluences and confluence combinations actually predict outcomes. EOS Phase 0, conducted
directly against the repository before any design discussion, found the proposal was not a new
capability at all: `SESSION_HISTORY.md` already named a six-stage clinical pipeline ending in
"Evidence," `ROADMAP.md` already carried a "Clinical Analytics" entry with nearly the same
purpose, and `CURRENT_STATE.md` had carried an unresolved "Evidence Engine vs Clinical Analytics
naming decision" as open technical debt since Session #13 — deferred again in #14 and #15.

Rather than pick one name, `git log --reverse` was used to date both terms directly: `Clinical
Analytics` entered in this repository's second commit (`6e18cb2`), before any domain modeling
had happened; `Evidence` entered five commits later, in Session #13's own commit (`4179663`),
as part of the same careful pass that produced Prescription as a first-class concept. Comparing
their actual definitions side by side — Evidence: singular, per-case, retrospective validation
of one Prescription; Clinical Analytics: plural, "insights into historical decision quality"
across cases — surfaced a genuine, previously-unnoticed architectural distinction rather than a
true naming collision: an early placeholder heading, never reconciled once later work produced a
more precise term for part of what it was gesturing at.

**Result:** Evidence and Clinical Analytics recorded as two layers, not competing names — Evidence
the immutable per-case record (Symptoms, Diagnosis, Prescription, Confluence Basis, Trader
Decision, Outcome, and eventually Lessons), Clinical Analytics the aggregate statistics layer
computed *only* over Evidence records, formalized as a rule ("Clinical Analytics SHALL NEVER
read from Diagnosis or Prescription directly") so that Clinical Analytics' output stays
historically honest as `diagnosticEngine.js` itself continues to evolve. See `ADR-008 (Evidence
and Clinical Analytics)` for the full record, including Responsibilities, Consequences, and
Open Questions. This resolution was independently cross-checked by a second, separately-run
review of the same repository before being finalized, which reached the same conclusion by the
same method and contributed the fuller Evidence record shape and the explicit isolation rule.

Both concepts remain **Planned** — this session resolved naming and architectural boundary only,
per explicit instruction to settle the question before any implementation begins. Confluence
Basis and Backtest-level Signal Attribution (the two implementation-facing ADRs this naming
decision was blocking) remain future work, sequenced after this ADR rather than folded into it.
One dependency worth flagging plainly: Evidence's design depends on Prescription v1, which
`EI-001` (recorded the same review cycle as this session) found is implemented but not currently
reachable from the running application — Evidence cannot be meaningfully *built*, only designed,
until that regression is addressed.

`CURRENT_STATE.md`, `ROADMAP.md`, and `DOMAIN_MODEL.md` were each updated in this same session to
reflect the resolution consistently — the Roadmap's existing dependency diagram, which showed
Clinical Analytics hanging beneath Prescription Lifecycle (never a validated dependency), was
corrected via a Session #16 note following this document's own established correction pattern,
rather than by silently redrawing the diagram.

---

# Engineering Session #17 — The PipDoctor Developer Toolkit, Extended

Session #17 opened as a request for five new engineering scripts — a start-of-session
dashboard, a pre-flight checklist, an engineering console, and two entirely new capabilities:
checkpoint archiving and checkpoint restoration. EOS Phase 0, run the same way as every prior
capability in this project, found three of the five already existed: Session #15's PDT
(`start-pipdoctor`, `verify-pipdoctor`, `status-pipdoctor`) covered the requested dashboard,
pre-flight checklist, and read-only console almost exactly, under different names. The two
requested as `start-pipdoctor.sh` and `verify-pipdoctor.sh` would have been near-total
duplicates of the existing (extension-less) tools of the same name; the requested
`engineering-console.sh` had the identical scope — non-launching, read-only awareness — as the
existing `status-pipdoctor`.

**Result: no fifth-and-sixth duplicate scripts.** `start-pipdoctor` and `verify-pipdoctor` were
extended in place with the genuinely new fields/checks requested (latest checkpoint, latest ADR
on the `start` dashboard; documentation-folder integrity, engineering-folder integrity, and
latest-checkpoint-detected added to `verify`'s checklist). The requested `engineering-console`
was folded into `status-pipdoctor` rather than shipped separately, since building it standalone
would have meant two scripts independently computing the same git branch/commit/working-tree
state. `checkpoint-pipdoctor` and `restore-pipdoctor` — genuinely new, nothing in the toolkit
did this before — were built as designed, automating the manual zip-plus-manifest checkpoint
process this project's own engineering sessions have been doing by hand.

**The Session #15 "no shared helper library yet" decision was revisited and explicitly
superseded, not silently changed.** That decision was correct for three scripts with modest,
tolerable duplication. Growing to five scripts — with two new ones needing the same repo-root
and git-state logic as the original three, plus genuinely new shared lookups (latest ADR,
latest Engineering Incident, latest checkpoint on disk) that didn't exist as a concern in
Session #15 — was judged to be the actual arrival of the trigger condition Session #15 itself
named ("real duplication pain," not a vague future point). `scripts/lib/common.sh` was
extracted accordingly. This is recorded as a considered reversal of a prior deliberate decision,
per this project's standing practice of never quietly overwriting a documented choice — the
same discipline applied to Evidence/Clinical Analytics in Session #16 and to Prescription/Case
History corrections via `EI-001`.

**The toolkit was also standardized on one language.** `start-pipdoctor` was Bash from Session
#15; `verify-pipdoctor` and `status-pipdoctor` were Node. Both were migrated to Bash this
session, so all five scripts and their shared library are one language rather than two — no
script in this toolkit does anything more complex than file checks, `git` calls, and running
`npm`, so no genuine technical case for keeping any of them in Node was found.

**`scripts/README.md`, referenced by `GIT_STANDARD.md` since Session #15 but never actually
created, was written this session** — the same documentation-references-something-missing
pattern already caught twice in this project (the missing `ADR-007`; `EI-001`), here at the
scale of a single file rather than a whole architectural record.

Every new and modified script was executed directly, not just read, before being considered
done — including deliberately breaking the build to confirm `verify-pipdoctor` exits non-zero
and `start-pipdoctor` still refuses to reach the dev server, and a full
`checkpoint-pipdoctor` → `restore-pipdoctor` round trip confirmed the restored copy's `src/`
and git history were byte-identical to the original before `restore-pipdoctor` was considered
working.

---

# Engineering Session #18 — Candlestick Chart Scrolling, Closed Out

Session #18 resumed PKG-003 (Chart UX Phase 2) deliberately, as its own isolated unit of work,
after Session #17's toolkit extension was fully committed — per explicit instruction to finish
one engineering package before opening the next, rather than let PKG-003 sit open indefinitely
while newer work (Evidence/Clinical Analytics, the toolkit) kept getting layered on top.

The working tree already carried two prior rounds of PKG-003 work as uncommitted changes: fixed
candle width as component state (Round 1) and a corrected, larger candle dataset (Round 2). Both
were real, verified fixes to real problems — but the chart still didn't scroll after either one,
because Round 1's own record disclosed that no browser automation had been available at the time
to check the actual DOM behavior it was reasoning about.

This session obtained that automation (headless Chromium via Playwright) and used it first,
before writing anything: confirmed `scrollWidth === clientWidth` — genuinely no overflow — then
traced it to a real cause neither prior round had found. `Modal.jsx` is not a portal, so the
candlestick chart's `<svg>` is a DOM descendant of `.chart-wrap`, a section it shares with an
unrelated dashboard chart; `.chart-wrap svg { width: 100% }`, correct for that dashboard chart,
was silently overriding the candlestick chart's real width on every render. Fixing that exposed
a second, independent issue — `width: auto` plus a definite CSS height resolves via the SVG's
intrinsic aspect ratio rather than its real content width — caught only because the first fix
was verified in-browser rather than assumed sufficient once it looked plausible.

Verification went further than the original scrolling bug: real pointer-driven scroll (mouse
wheel, not just programmatic `scrollLeft`), narrower desktop viewports (1100–1200px, where
visible-candle count is 60–67 rather than the 82–98 seen at ~1400px+ — confirmed consistent with
the original requirement's own wording, which scoped the 80–120 target to "a normal desktop
viewport... depending on viewport width" rather than stating it as universal, so this is recorded
as an observed design characteristic rather than an unresolved gap), and a window resize while
the modal was already open (no breakage; `scrollLeft` clamps natively). Left genuinely
unverified and disclosed as such: Live mode's actual data fetch, which this sandbox's network
restrictions block end-to-end.

Two claims in `CHANGELOG.md`'s existing Round 1 entry were found to be wrong once actually
checked against a browser — that `.chart-wrap svg` was scoped elsewhere, and that no browser
automation was available. Both were corrected with visible notes rather than silently rewritten,
the same practice already established for `ROADMAP.md`'s Session #10/#12/#13 corrections and
`ADR-006`'s pointer to `EI-001`.

**Result:** `ADR-009 (Candlestick Chart Scrolling Architecture)` records the architecture PKG-003
actually arrived at — real DOM overflow rather than a scaled-to-fit SVG, component-owned CSS
sizing rather than trusting an ancestor's stylesheet to leave a component alone, and a reusable
focus-scroll extension point — plus the general lesson: a broad ancestor-plus-bare-tag CSS
selector creates a hidden dependency on every current *and future* descendant, including ones
added later through a non-portal modal that shares a DOM ancestor without anyone intending it to.

PKG-003 is closed as its own isolated checkpoint before any further work on Evidence/Clinical
Analytics implementation or the explainability work discussed in earlier sessions — per this
session's explicit instruction to finish one package before starting the next.

**Addendum — independent manual verification (post-Session #18): PASS.** After the `c578145`
checkpoint was committed, the Project Owner independently verified the candlestick chart's
behavior by hand, directly in a browser, against the installed checkpoint — separately from this
session's own Playwright-driven pass. All nine checks in the Project Owner's own verification
list passed: chart open, many candles visible, bidirectional mouse scroll/drag, newest-candle
accessibility, correct behavior at a narrower viewport, correct behavior across a close/reopen
cycle, and no clipping/overlay/layout problems. Recorded here as an addendum to this session's
entry, not a new session, since it's a confirming follow-up on already-completed work rather
than new engineering activity — consistent with how corrections and follow-ups are recorded
elsewhere in this document (e.g. the Session #13 addendum on Journal Entry). No implementation
changes resulted; none were needed. Full detail in `CHANGELOG.md`'s Round 3 addendum and
`ADR-009`'s updated verification status.

---

# Engineering Session #19 — Diagnosis Explainability, First of Three Sequenced Packages

Session #19 opened with an EOS-style architecture review, deliberately before any code: two
candidate next packages — Evidence/Clinical Analytics implementation and Diagnosis
Explainability — reviewed against the actual repository at `a96a8a0`, not from memory of the
earlier design discussion that produced `ADR-008`.

The review found Explainability required no new domain modeling at all: `diagnose(pair)` already
returns `active` (every contributing confluence with `key`/`label`/`points`), and
`pair.confluences` already carries the inactive set — both already computed, neither currently
surfaced beyond a prose summary sentence. This closed `ADR-003`'s own Open Question #2, open
since that ADR was written. The review recommended Explainability precede Evidence capture: no
dependency on `EI-001` (which still blocks Prescription's fields specifically), classified by
this project's own Session #12 review as lighter "UX / Supporting Infrastructure" rather than
Core Domain work, and practically useful as a way to validate what shape a Contributing/Not-
Present grouping should take before that shape gets frozen into a future immutable Evidence
record.

**A second, narrower Phase 0 pass — done specifically while drafting `ADR-010` — found something
the first review missed:** `ConfluencePanel.jsx` already existed, was already imported and
rendered in `App.jsx`, and already iterated every confluence, active and inactive, with a ✓/–
flag distinguishing them. The actual gap was smaller than originally scoped — not "build a
panel," but "split an existing, already-shipped panel into two clearly labeled groups instead of
one flag-differentiated list," and stop showing a point value next to confluences that
contributed nothing (`+{c.points}` was rendering unconditionally, including for inactive
confluences, which risked being read as a partial contribution). `ADR-010` was written around
this corrected, smaller scope rather than the originally-assumed one — caught before any code
was touched, not after.

`ConfluencePanel.jsx` was restructured into "Contributing Signals" and "Signals Evaluated but Not
Present," reading the same `pair.confluences` prop it already received — no new prop, no new data
source, no change to `diagnosticEngine.js`. Verified in a real browser across four cases, not
three: the two named representative cases beyond the obvious (EUR/USD, 6/8 active, 90%
confidence, Bullish; GBP/USD, 5/8 active, 65% confidence, Bearish) plus USD/JPY (2/8 active,
Neutral) for the low-signal case — and, since none of the four real Demo pairs naturally produces
a literal zero-active state, a temporary, never-committed edit forcing USD/JPY's confluences all
inactive to directly exercise the empty-state branch ("No signals are currently contributing."),
confirmed rendering correctly, then reverted and diffed clean before commit.

**A separate, explicitly-labeled documentation correction, not part of `ADR-010`'s decision, per
explicit instruction:** `DOMAIN_MODEL.md`'s canonical Confluence key list (validated Session #09)
was found missing `pattern` — live in `src/data/pairs.js` since `ADR-009`'s chart work, never
synced back despite the Session #09 note's own instruction to keep it in sync. Corrected in the
same session, recorded as its own finding.

`ADR-011` (Evidence Capture) and `ADR-012` (Clinical Analytics) remain named, scoped, and
deliberately not started — this session's own review explicitly recommended not beginning either
until `ADR-010` was reviewed and closed.

---

# Engineering Session #20 — Checkpoint Archive Integrity, Enforced By the Tool Itself

Session #20 fixed a real, twice-hit bug in `checkpoint-pipdoctor` rather than continuing to work
around it by hand. Two prior sessions each independently hit the same failure: a
`HANDOFF_MANIFEST.md` written to the repo root before running `checkpoint-pipdoctor` got
archived into `pipdoctor.zip` along with everything else, caught only by manually extracting the
built zip and running `git status` inside it — a real, repeatable verification step, but one
that depended on remembering to do it by hand every time.

Phase 0 against the script's actual implementation found the root cause precisely: the zip step
archived whatever was currently sitting at the repo root, excluding only `node_modules/` and
`dist/` — no exclusion existed for `HANDOFF_MANIFEST.md` specifically. The manifest-copy-into-
checkpoint-folder step already ran *after* the zip step in the script's own order; reordering
internal steps would not have fixed anything, since the bug was never about step sequence within
the script — it was about what the zip step itself was willing to include.

Fixed two ways, deliberately redundant: (1) `HANDOFF_MANIFEST.md` is now explicitly excluded from
the `zip` command itself, the same way `node_modules`/`dist` already were — structurally
guaranteed regardless of when the manifest was created relative to running the script; (2) a new
automated integrity check runs immediately after the archive is built, inspecting
`pipdoctor.zip`'s own contents (via `unzip -l`, no extraction needed) for `HANDOFF_MANIFEST.md`,
`node_modules/`, or `dist/` — if any are found, the script fails loudly, deletes the incomplete
checkpoint, and exits non-zero, rather than reporting success on a contaminated archive. This
directly answers the instruction to have "the tool itself enforce the invariant rather than
relying on a later manual extraction check."

Explicitly preserved, not accidentally broken by the fix: legitimate uncommitted work-in-progress
still gets captured in every checkpoint — the fix targets one specific, named delivery artifact,
not untracked files in general, since checkpointing real in-progress work (demonstrated
repeatedly across this project's own history, including this very session's own uncommitted
script edit) is the tool's actual purpose, not a bug to guard against.

Verified by real execution, not just written: reproduced the exact original failure (manifest
present at repo root, then run the script) and confirmed the fixed version excludes it from the
zip while still copying it into the checkpoint folder; deliberately re-broke the exclusion
temporarily to confirm the new integrity check actually fires, reports clearly, and cleans up the
bad checkpoint directory rather than being a no-op; confirmed the normal no-manifest case still
works; independently confirmed via `unzip -l` (not the script's own success message) that
`node_modules/`, `dist/`, and the manifest are absent while `.git` (388 objects) and a real
uncommitted file are both still present in the resulting archive.

Scoped deliberately narrow, per instruction: `checkpoint-pipdoctor` only. No product code,
`ADR-010`, or the current baseline (`0d42d1f` on `a96a8a0`) touched or amended.

---

# Engineering Session #21 — Evidence Snapshot (ADR-011)

Session #21 followed the full sequence requested: Phase 0 investigation, architecture discussion
(the `evidenceSnapshot` proposal was deliberately stress-tested rather than accepted as first
drafted — see the discussion transcript preceding `ADR-011`'s approval), `ADR-011` written and
approved, implementation plan reviewed, then implementation.

**Architecture review corrected the original proposal on two points before anything was built.**
Evidence Snapshot's *definition* was decoupled from where it's *stored* — a pure builder
(`buildEvidenceSnapshot(pair)`, `src/lib/evidenceSnapshot.js`, mirroring `opportunitySignature.js`)
that Journal Entry merely consumes, rather than a field defined as part of Journal Entry's own
schema — specifically so a future Backtester producer could call the identical function
unmodified. And the working definition itself was refined to explicitly include inactive
confluences ("what did and did not contribute"), correcting a version that would have silently
dropped exactly the data `ADR-010` had just finished surfacing in the UI two sessions earlier.

**A real discrepancy was found during implementation, not assumed away.** `ADR-011`'s own draft
stated Demo-mode pairs never compute pattern detection, alongside EMA/MACD/RSI-divergence/
engulfing. Real browser verification (Scenario 2, logging a Demo-mode GBP/USD setup) showed
`patternDetected` populated in a Demo entry's snapshot. Checked against `pairs.js` directly:
Demo mode runs the same `detectPattern()` function against its own generated candle history that
Live mode uses — the code's own comment says so explicitly ("so demo mode isn't faking this
either"). `ADR-011`, `DOMAIN_MODEL.md`, and the builder module's own docstring were all corrected
to reflect this — the null-vs-populated boundary runs per-field, not per-producer, and only
EMA/MACD/RSI-divergence/engulfing are genuinely Demo-null.

**A second, smaller issue was caught before it shipped, not after.** The first draft of
`recordOutcome` always set `closePrice` from its destructured parameter, even when a caller
(the Journal's quick outcome buttons) never passed one — silently overwriting any existing
`closePrice` with `undefined`, a real regression against the old `updateEntry`'s partial-patch
semantics. Fixed to preserve the existing value when not supplied, before any browser testing.

**Verification, real not assumed:**
- Backtester producer-independence: a standalone script called `buildEvidenceSnapshot` unmodified
  across 16 simulated backtest bars built via the exact `buildLivePair` call pattern `backtest.js`
  itself uses — all 16 succeeded, and the deep-freeze mutation check correctly threw.
- Six browser scenarios, headless Chromium via Playwright: Live-mode logging could not be verified
  end-to-end in this sandbox (the same standing network restriction already recorded against
  `ADR-009` — `"Live data error: Network request to Twelve Data failed"`, confirmed and recorded,
  not silently skipped); Demo-mode logging confirmed a fully-populated, correctly-shaped snapshot;
  inactive confluences confirmed present and matching `ConfluencePanel`'s own rendering; in-memory
  deep-freeze confirmed via the Node-side compatibility script; the persistence invariant
  (resolving an outcome must not alter the serialized `evidenceSnapshot`) confirmed byte-identical
  before and after; and a genuinely pre-`ADR-011`-shaped entry (no `evidenceSnapshot` key at all)
  loaded and displayed with zero page errors.

`diagnosticEngine.js`, `chartPatterns.js`, `patterns.js`, and `backtest.js` — untouched, confirmed
by diff review before commit. The Backtester was not wired into persistence, per scope.

**Refinement (Session #22, before any commit):** final architecture review before staging found
one real gap in the not-yet-committed `ADR-011`: `basis.macdCross`/`rsiDivergence`/
`engulfDirection` each return `null` for two genuinely different reasons — insufficient data to
evaluate, or a real evaluation with no qualifying signal — collapsed into the same value. Traced
directly rather than assumed: confirmed this is a single, producer-level fact (all three fields
set together, unconditionally, in `buildLivePair.js`'s one return statement, or never set at all
in `pairs.js` — never a mixed state), and confirmed via `backtest.js`'s own `MIN_LOOKBACK = 60`
comment that the "insufficient data" branch isn't practically reachable by either current
producer. Fixed with one new field, `basis.indicatorsComputed`, computed via an explicit
group-presence check (`hasOwnProperty`, not inferred from `ema20` as a proxy) — not three
independent `{value, evaluated}` pairs, since the underlying fact is shared, not per-field.
Verified via both the real Backtest-shaped producer path (Cases 1 and 2 — positive and
evaluated-negative, both observed with real data) and real Demo-mode browser logging (Case 3 —
`indicatorsComputed: false`, confirmed for two different Demo pairs). Persistence invariant and
deep-freeze coverage re-confirmed with the new field included. Since `ADR-011` was still
uncommitted at this point, this is recorded as a refinement made before freezing the decision
into history, not a correction of an already-committed record.

---

# Emerging Engineering Principles

Throughout development, several recurring principles naturally emerged.

Rather than being designed up front, these principles were discovered through implementation and retrospective review.

Among them:

- Reality over theory.
- Validate before implementing.
- Smallest meaningful increment.
- Canonicalize at the boundary.
- Domain before persistence.
- Documentation earns its existence.
- Creation and integration are separate decisions.
- No intentional technical debt.
- A concept without a consumer is untested, not proven.
- Prefer the simplest domain concept that completely answers the current business question.
- A validated capability is a fact about the roadmap, not just about itself.
- A capability's contract deserves the same explicit validation as its existence.
- The Roadmap is a catalogue of potential capabilities, not a queue.
- A stated dependency is a hypothesis until an implementation has actually tested it.
- Documentation that describes a decision is not a substitute for the decision having been validated.
- Naming a concept correctly from day one is worth a smaller increment; renaming later is worth avoiding.
- Immutable, point-in-time snapshots and live-recomputed aggregates are different families — a capability
  should know which one it is before it's built.
- A finding made while verifying one increment does not have to be fixed inside that increment.
- Duplication first, abstraction second — an abstraction earns its existence the same way a capability
  does, through demonstrated need, not anticipation.
- Engineering infrastructure and product architecture are different domains and deserve different
  documentation, even within the same repository.

Collectively, these principles now guide architectural decision-making throughout the project.

---

# The Evolution of the Domain

The platform's vocabulary has steadily matured.

Current first-class domain concepts include:

- Opportunity
- Opportunity Identity
- Opportunity Signature
- Opportunity Lookup
- Case History
- Diagnosis
- Prescription
- Journal Entry

> **Correction (Session #13):** every prior revision of this document, including this session's own
> earlier draft of this exact note, stated that Journal Entry was "not yet formally defined as a Core
> Domain Concept in `DOMAIN_MODEL.md`." That claim was true when Session #09 first recorded it, but it was
> never re-checked against the actual document afterward — it was simply repeated, unverified, through
> Session #12 and into this session's own first draft. `DOMAIN_MODEL.md` (`engineering/bootstrap/`)
> **does** define Journal Entry in full — Definition, Responsibility, Representation, Characteristics, and
> Derived Rules, the same structure every other domain concept receives — and has since the "Trusted
> History Consolidation" maintenance entry in `CHANGELOG.md`, which happened between Session #11 and
> Session #12 and explicitly added it. This is recorded here plainly, not quietly fixed, because it is
> exactly the failure mode this project has repeatedly caught elsewhere (`docs/16-Troubleshooting.md`,
> the frozen Engineering Handbook): a note that was accurate once, falsified by a later change, and
> carried forward without anyone re-verifying it — this time, in this project's own documentation, by
> this project's own author.

Future concepts are expected to build naturally upon these foundations rather than replacing them.

Examples include:

- Opportunity Similarity
- Case Engine (broader — cross-Identity continuity)
- Case Lifecycle
- Prescription Lifecycle (broader — position/broker state, scale/close/reassess)
- Trader Decision
- Setup Classification

> **Note (Session #12):** "Case" as a bare term was retired from this list in favor of the two distinct
> concepts it turned out to describe — Case History (implemented, Session #12) and the broader Case Engine
> (still Planned). Treating them as one undifferentiated future concept was itself part of what made the
> Roadmap's dependency claim harder to validate.

> **Note (Session #13):** the same pattern repeated with "Prescription Engine," split into Prescription v1
> (implemented) and Prescription Lifecycle (still Planned) — see `ADR-007` and `ADR-004`'s follow-up note.
> Trader Decision is listed here as reserved in the data model (`traderAction`) but genuinely unbuilt — no
> UI, no validated need surfaced yet, deliberately not pre-declared as a queued capability.

Each future capability is expected to justify its existence through the same validation process established by EOS.

---

# Looking Forward

PipDoctor is no longer evolving primarily through feature requests.

Instead, it evolves through the gradual discovery and validation of domain concepts.

Every new capability is expected to:

- solve a current architectural problem,
- introduce the smallest meaningful change,
- preserve clear responsibilities,
- and strengthen the platform for future capabilities.

The roadmap should continue to determine the pace of development rather than implementation momentum.

---

# Closing Reflection

One of the most significant outcomes of the project's early engineering sessions was the realization that software quality depends as much on disciplined decision-making as it does on implementation.

The Engineering Operating System and the domain-first approach together provide a framework for making those decisions deliberately.

Future engineers are encouraged to continue this philosophy:

> **Validate the concept. Introduce the domain. Integrate only when value is immediate.**

That principle reflects not only the architecture of PipDoctor, but the engineering mindset that shaped its development.