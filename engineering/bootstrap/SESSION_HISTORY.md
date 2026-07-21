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

Collectively, these principles now guide architectural decision-making throughout the project.

---

# The Evolution of the Domain

The platform's vocabulary has steadily matured.

Current first-class domain concepts include:

- Opportunity
- Opportunity Identity
- Opportunity Signature
- Opportunity Lookup
- Diagnosis
- Journal Entry

> **Note:** Journal Entry is listed here as it has been in prior revisions of this document, but it is not
> yet formally defined as a Core Domain Concept in `DOMAIN_MODEL.md`. This gap predates Session #09 and was
> not resolved during that session, as it was not a prerequisite for any capability reviewed. It remains an
> open documentation item for a future session.

Future concepts are expected to build naturally upon these foundations rather than replacing them.

Examples include:

- Opportunity Similarity
- Case
- Case Lifecycle
- Setup Classification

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