# PipDoctor Engineering Brief

> **Engineering Context**
>
> This document provides the architectural and engineering context for PipDoctor.
> It is intended for engineers joining the project after development has already begun and should be read after `README_FIRST.md` and `CURRENT_STATE.md`.

---

# Purpose

PipDoctor is not being developed as a traditional feature-driven application.

Its long-term goal is to become a clinically inspired decision-support platform for traders, where engineering decisions are guided by the domain model rather than by immediate implementation needs.

The architecture is intentionally evolving through small, validated capabilities.

Each capability is expected to earn its place within the domain before becoming part of the application's execution flow.

---

# Engineering Philosophy

Several principles have emerged during development.

These principles are considered part of PipDoctor's engineering culture.

---

## Reality Over Theory

Architecture should evolve from the current system rather than from speculation.

Before introducing a new abstraction, validate that the existing architecture naturally supports it.

Implementation follows understanding.

---

## Smallest Meaningful Increment

Every engineering session should introduce the smallest capability that provides meaningful architectural value.

Avoid solving multiple architectural questions within a single sprint.

A small, well-understood capability is preferable to a large, partially understood one.

---

## Domain Before Implementation

PipDoctor is increasingly domain-driven.

New concepts are introduced because they belong in the problem domain—not because they simplify today's implementation.

The domain model should shape the software, not the other way around.

---

## Canonicalize at the Boundary

Domain modules should expose a single authoritative representation.

Incoming data may vary.

Outgoing domain objects should not.

Presentation layers remain responsible for formatting information for users.

---

## Creation Does Not Imply Integration

Introducing a domain concept and integrating it into the application are separate engineering decisions.

A capability may exist independently until an existing or immediately planned feature becomes its first legitimate consumer.

Avoid introducing runtime dependencies solely in anticipation of future use.

---

## Validate Representation Before Persistence

Representation and persistence are separate concerns.

First determine what a concept is.

Only afterwards determine whether, where, or how it should be stored.

Storage decisions should never define the domain model.

---

# Engineering Operating System (EOS)

Development follows **EOS v1.0**.

Each engineering session progresses through the following phases:

0. Capability Review
1. Validation
2. Implementation Planning
3. Implementation
4. Local Validation
5. Engineering Review
6. Sprint Closeout

EOS exists to improve engineering decisions rather than increase process.

A sprint is considered successful if it reaches the correct architectural decision—even if that decision results in less implementation.

---

# Domain-Driven Evolution

The current roadmap reflects the gradual discovery of PipDoctor's domain.

Capabilities build upon one another instead of existing as isolated features.

Current progression:

```text
Opportunity
        │
        ▼
Opportunity Identity
        │
        ▼
Opportunity Signature
        │
        ▼
Opportunity Similarity
        │
        ▼
Opportunity Lookup
        │
        ▼
Case Engine
        │
        ▼
Case Lifecycle
        │
        ▼
Analytics
```

Every capability should introduce one clearly defined responsibility.

---

# Current Domain Vocabulary

The following concepts are considered stable parts of the domain language.

## Opportunity

A market setup currently under clinical evaluation.

---

## Opportunity Identity

Answers:

> "What opportunity is this?"

Provides a stable identifier.

Canonical representation:

```text
PAIR:BIAS
```

Example:

```text
EURUSD:BULLISH
```

---

## Opportunity Signature

Answers:

> "What does this opportunity currently look like?"

Provides a deterministic snapshot of the diagnostic state.

Example:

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

Identity and Signature intentionally solve different problems.

---

# Documentation Philosophy

Documentation exists to preserve engineering understanding.

Every document should have a clear purpose.

Current categories are:

Repository root

* README.md
* CHANGELOG.md
* LICENSE

Engineering documentation

* docs/
* engineering/

Bootstrap documentation

* README_FIRST.md
* CURRENT_STATE.md
* ENGINEERING_BRIEF.md
* ROADMAP.md
* SESSION_HISTORY.md

Avoid creating documentation that merely duplicates information already available elsewhere.

---

# Architectural Expectations

Future engineering work should strive to:

* preserve separation of responsibilities
* prefer composition over coupling
* introduce deterministic domain modules
* keep React focused on orchestration and presentation
* avoid leaking UI concerns into the domain model
* integrate new capabilities only when justified by a concrete consumer

The architecture should evolve through validation rather than speculation.

---

# Working Style

Engineering sessions are collaborative.

Discussion is encouraged before implementation.

Implementation packages should:

* define the capability
* identify the files affected
* explain why each file changes
* preserve existing behavior unless intentionally modified

Validation is considered part of implementation, not an optional activity.

---

# Definition of Success

A successful engineering session is not measured by the number of lines of code written.

Success is measured by whether the session:

* strengthened the domain model,
* preserved architectural clarity,
* avoided unnecessary complexity,
* validated its primary assumption,
* and left the repository in a cleaner state than before.

That philosophy has guided the evolution of PipDoctor and should continue to guide future engineering decisions.

---

# Final Note

PipDoctor is intended to evolve into a long-lived engineering platform.

Every capability should improve not only the software itself but also the clarity of the domain model that supports it.

When in doubt:

Understand first.

Validate second.

Implement third.

Let the roadmap—not momentum—determine what comes next.