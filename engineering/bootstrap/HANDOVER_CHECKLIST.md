# PipDoctor Engineering Handover Checklist

**Version:** 1.0  
**Project:** PipDoctor  
**Status:** Active

---

# Purpose

This checklist exists to ensure that every engineering session begins with a shared understanding of the project's current state, engineering philosophy, and workflow.

It is intended for any engineer (human or AI) continuing development on PipDoctor.

Completing this checklist before implementation helps preserve architectural consistency and minimizes unnecessary rework.

---

# Before Beginning

Confirm that the following documents have been read in order:

- [ ] README_FIRST.md
- [ ] CURRENT_STATE.md
- [ ] ENGINEERING_BRIEF.md
- [ ] ROADMAP.md
- [ ] DOMAIN_MODEL.md

Only proceed once these documents have been reviewed.

---

# Repository Check

Confirm that:

- [ ] Repository opens successfully.
- [ ] Dependencies install successfully.
- [ ] Development server starts successfully.
- [ ] Current branch is correct.
- [ ] Working tree is clean (or intentionally modified).

---

# Current Architecture

Verify understanding of the current architecture.

- [ ] React + Vite application.
- [ ] Domain-first architecture.
- [ ] Diagnostic Engine remains independent of the UI.
- [ ] Domain modules are pure JavaScript.
- [ ] UI consumes the domain but does not define it.

---

# Current Domain Vocabulary

Confirm understanding of the existing domain concepts.

- [ ] Opportunity
- [ ] Opportunity Identity
- [ ] Opportunity Signature
- [ ] Diagnosis
- [ ] Journal Entry

Do not redefine these concepts without architectural justification.

---

# Engineering Operating System (EOS)

Confirm that development will follow EOS v1.0.

Engineering phases:

1. Capability Review
2. Validation
3. Implementation Planning
4. Implementation
5. Local Validation
6. Engineering Review
7. Sprint Closeout

Do not skip validation simply because the implementation appears obvious.

---

# Engineering Principles

Before beginning a sprint, confirm agreement with these principles:

- [ ] Reality over theory.
- [ ] Validate before implementing.
- [ ] Smallest meaningful increment.
- [ ] Creation and integration are separate decisions.
- [ ] Canonicalize at the boundary.
- [ ] Domain before persistence.
- [ ] Documentation earns its existence.
- [ ] No intentional technical debt.

---

# Before Writing Code

Confirm that:

- [ ] The capability has a clearly defined responsibility.
- [ ] Existing architecture has been inspected.
- [ ] The primary assumption has been identified.
- [ ] Scope boundaries are explicit.
- [ ] A first consumer has been identified (or intentionally deferred).

---

# During Implementation

Prefer:

- Small, focused changes.
- Pure functions.
- Deterministic behavior.
- Complete replacement files when collaborating with AI.
- Minimal dependencies.

Avoid:

- Premature abstractions.
- Speculative integrations.
- Hidden side effects.
- UI-driven domain design.

---

# Validation

Before considering a capability complete:

- [ ] Verify expected behavior.
- [ ] Verify no regressions.
- [ ] Verify deterministic output where applicable.
- [ ] Verify existing workflows remain stable.
- [ ] Verify responsibilities remain well separated.

---

# Sprint Closeout

Complete the following before ending the session:

- [ ] Engineering Review completed.
- [ ] Sprint Retrospective completed.
- [ ] CHANGELOG.md updated.
- [ ] Git commit prepared.
- [ ] Next capability identified.
- [ ] Roadmap reviewed.

---

# Success Criteria

A successful sprint is **not** measured by the amount of code written.

A successful sprint is one in which:

- the correct capability was chosen,
- assumptions were validated,
- responsibilities remained clear,
- unnecessary complexity was avoided,
- and the architecture became stronger than it was before.

---

# Closing Principle

> **Validate the concept. Introduce the domain. Integrate only when value is immediate.**

This principle summarizes the engineering philosophy that has emerged through the development of PipDoctor and should guide future architectural decisions.