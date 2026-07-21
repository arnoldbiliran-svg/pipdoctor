# PipDoctor Engineering Bootstrap

> **Read this document before making any engineering decisions.**

---

# Purpose

Welcome to the PipDoctor engineering project.

This repository is more than an application source code repository. It is the home of an evolving clinical decision-support platform built through disciplined, capability-driven engineering.

Before implementing features, modifying architecture, or proposing new capabilities, every engineer should first understand the project's engineering philosophy and domain language.

This bootstrap package provides that foundation.

---

# Reading Order

The documents in this directory are intended to be read in the following order:

1. **README_FIRST.md** *(this document)*
2. **ENGINEERING_BRIEF.md**
3. **CURRENT_STATE.md**
4. **EOS_v1.md**
5. **ROADMAP.md**
6. **DOMAIN_MODEL.md**

Each document builds upon the previous one.

---

# Engineering Philosophy

PipDoctor is engineered according to a small set of guiding principles.

These principles influence every architectural and implementation decision.

- Reality over Theory
- Validate Before Implementing
- Smallest Meaningful Increment
- Validate the Domain Before Persistence
- Creation ≠ Integration
- Canonicalize at the Boundary
- Architecture Should Earn Complexity
- Documentation Must Earn Its Existence

These principles are explained in detail throughout the Engineering Handbook.

---

# Engineering Workflow

Development follows the **Engineering Operating System (EOS)**.

Every capability progresses through the same engineering lifecycle:

1. Capability Review
2. Validation
3. Implementation Planning
4. Implementation
5. Local Validation
6. Engineering Review
7. Sprint Closeout

Implementation is the consequence of validated architectural decisions—not the starting point.

---

# Domain-Driven Engineering

PipDoctor is developed by introducing domain concepts before application behavior.

Examples include:

- Opportunity
- Opportunity Identity
- Opportunity Signature

Each concept must earn its place in the domain model before becoming part of the application's execution flow.

---

# Expectations

When contributing to PipDoctor:

- Understand the domain before writing code.
- Prefer extending existing concepts over introducing new ones.
- Preserve single responsibility wherever possible.
- Resist speculative implementation.
- Keep changes focused and intentionally scoped.
- Validate assumptions before modifying architecture.

When in doubt, choose the smallest meaningful capability that advances the platform.

---

# Current Status

This bootstrap package reflects the current engineering state of PipDoctor.

For the latest capability status and completed work, continue with:

> **CURRENT_STATE.md**

---

# Handbook Relationship

This bootstrap package serves as the entry point to the complete **PipDoctor Engineering Handbook**.

The handbook expands upon these documents with detailed explanations of the platform, architecture, engineering process, domain model, and roadmap.

The bootstrap package answers:

> **"How should I begin?"**

The handbook answers:

> **"How does PipDoctor work, and why was it engineered this way?"**

---

# Final Note

Engineering decisions within PipDoctor should be intentional, incremental, and supported by evidence.

Every capability should strengthen the platform while preserving clarity, maintainability, and architectural integrity.

The objective is not merely to produce working software, but to cultivate a platform whose design remains understandable and justifiable as it evolves.

Welcome to PipDoctor Engineering.