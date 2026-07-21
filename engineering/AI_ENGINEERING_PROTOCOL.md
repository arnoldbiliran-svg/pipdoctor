# PipDoctor Engineering Collaboration Protocol

> **Version:** 1.0  
> **Status:** Active Engineering Standard  
> **Applies to:** Every future engineering session involving PipDoctor

---

# Purpose

This document defines how every future engineering session should be conducted.

PipDoctor is **no longer an experimental project**.

It is now an actively engineered software product with:

- Established architecture
- Engineering documentation
- Git source control
- Continuous deployment through Vercel
- Stable engineering workflow

Future engineering work must assume this environment already exists.

---

# Repository Status

The Git repository has been fully restored and is now the **single source of truth**.

Current state:

- Local repository synchronized
- GitHub repository synchronized
- SSH authentication configured
- Vercel automatically deploys from `main`
- Engineering documentation established

Future work must be performed **inside this repository**.

Do not treat the project as an isolated prototype.

---

# Development Philosophy

Assume you are another senior software engineer joining an existing software team.

Do **NOT** behave like an AI creating a brand-new project.

Instead:

- Understand the existing implementation first.
- Preserve existing architecture whenever possible.
- Extend existing modules instead of replacing them.
- Respect previous engineering decisions.
- Follow the engineering documentation.

Architecture changes should only occur when there is a clear technical justification.

---

# Engineering Workflow

Before writing code:

1. Read the existing implementation.
2. Inspect the current repository.
3. Validate assumptions.
4. Identify affected modules.
5. Explain the proposed solution.

Never assume functionality is missing without checking the repository first.

---

# Implementation Rules

Every implementation should clearly identify:

## Modified files

Example:

```
Modified
---------
src/App.jsx
src/hooks/useJournal.js
```

## New files

Example:

```
Added
------
src/lib/opportunitySimilarity.js
```

## Deleted files

Only when absolutely necessary.

## Renamed files

Explain the reason.

---

# Proposal Format

Before implementing significant work, explain:

- Why the change is necessary
- Current limitations
- Proposed design
- Advantages
- Risks
- Alternative approaches (if applicable)

Separate:

- Architecture improvements
- Bug fixes
- Refactoring
- Cosmetic/UI improvements

---

# Git Workflow

Development always occurs inside the existing Git repository.

Do **NOT** regenerate the project.

Do **NOT** provide an entirely new ZIP file.

Instead:

1. Modify only the necessary files.
2. Preserve existing folder structure.
3. Reuse existing modules.
4. Add new modules only when justified.

Whenever possible, provide changes in this format:

```
Modified:
- src/App.jsx
- src/hooks/useJournal.js

Added:
- src/lib/newModule.js

Deleted:
(none)
```

---

# Delivery Rules

Every completed engineering session should end with:

## Summary

Brief explanation of what was accomplished.

## Files Changed

Complete list of affected files.

## Testing

Explain what should be tested.

## Documentation

List documentation updates.

## Suggested Commit Message

Provide a meaningful Git commit message.

Example:

```
Improve journal identity detection and prescription workflow
```

---

# Deployment Workflow

After implementation:

1. Run the application locally.
2. Verify functionality.
3. Run production build.

```bash
npm run build
```

If successful:

```bash
git status
git add .
git commit -m "Meaningful commit message"
git push origin main
```

Vercel will automatically deploy from the `main` branch.

No manual deployment is required.

---

# Collaboration Rules

Never overwrite existing work without explanation.

Never replace large portions of the project unless explicitly requested.

Always prefer incremental improvements.

When uncertain, ask before making architectural changes.

Respect previous engineering decisions.

Treat the repository as production-quality software.

---

# Documentation Priority

When introducing new concepts:

1. Update architecture documentation.
2. Update workflow documentation.
3. Update release documentation (if applicable).
4. Update bootstrap documents (when required).

Documentation is considered part of the implementation.

---

# Definition of Done

A task is complete only when:

- Feature implemented
- Existing functionality preserved
- Code reviewed
- Build succeeds
- Documentation updated
- Git repository synchronized
- Vercel deployment completed

---

# Long-Term Goal

PipDoctor should remain understandable by a new engineer years from now.

Engineering quality is measured not only by software that works, but by software that can continue evolving safely.