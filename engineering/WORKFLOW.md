# WORKFLOW.md

# PipDoctor Engineering Workflow

**Version:** 1.0
**Last Updated:** July 2026

---

# Purpose

This document defines the standard engineering workflow for PipDoctor.

Its purpose is to ensure that every development session follows the same disciplined process regardless of whether work is performed by the project owner, another engineer, or an AI coding assistant.

The workflow emphasizes:

- predictable development
- documentation-first thinking
- traceable changes
- production stability
- reproducible releases

---

# Engineering Philosophy

Every coding session should answer three questions:

1. Why are we making this change?
2. What part of the system does it affect?
3. How do we know it works?

Code is only one part of engineering.

Documentation, testing, review, and deployment are equally important.

---

# Standard Development Cycle

Every engineering session should follow this sequence.

```
Plan
    ↓
Review Documentation
    ↓
Implement
    ↓
Test
    ↓
Update Documentation
    ↓
Commit
    ↓
Push
    ↓
Automatic Deployment
    ↓
Verify Production
```

Skipping steps should be the exception, not the rule.

---

# 1. Planning

Before writing code:

- Understand the problem.
- Identify affected components.
- Determine whether architecture changes are required.
- Decide whether documentation must be updated.

Questions to ask:

- Does this affect the user experience?
- Does this affect the domain model?
- Does this introduce a new concept?
- Does this change existing behavior?

---

# 2. Documentation Review

Review any relevant documentation before implementation.

Possible documents include:

- PRODUCT_VISION.md
- NORTH_STAR.md
- CHANGELOG.md
- Engineering Handbook
- Architecture notes
- Sprint documentation

Documentation is the source of truth.

Code should implement the documented design—not redefine it.

---

# 3. Implementation

Implementation should prioritize:

- simplicity
- readability
- maintainability
- consistency

Avoid quick fixes when a clean design is possible.

Every feature should have a clear purpose.

---

# 4. Testing

Every completed feature must be tested.

Testing includes:

- UI behavior
- business logic
- regression testing
- edge cases
- responsive layout (if applicable)

No feature is complete until it has been exercised.

---

# 5. Documentation Update

Documentation should be updated whenever:

- architecture changes
- new concepts are introduced
- workflows change
- engineering practices change
- major UI behavior changes
- developer onboarding changes

Small visual tweaks usually do not require documentation.

New concepts almost always do.

---

# 6. Git Review

Before committing:

```

git status

```

Review modified files.

Then:

```

git diff

```

Understand exactly what changed.

Never commit blindly.

---

# 7. Commit

Stage changes:

```

git add .

```

Commit using meaningful messages.

Examples:

```

git commit -m "Add opportunity identity engine"

git commit -m "Improve candlestick modal responsiveness"

git commit -m "Introduce journal trust scoring"

```

Avoid messages like:

```

update

changes

fix

misc

```

Every commit should explain its purpose.

---

# 8. Push

Push to GitHub:

```

git push

```

PipDoctor uses SSH authentication.

No username or password should be required.

---

# 9. Automatic Deployment

Every successful push automatically triggers:

GitHub
↓

Vercel Production Deployment

No manual deployment is required.

---

# 10. Production Verification

After deployment:

- Open the production site.
- Confirm deployment completed.
- Verify new functionality.
- Check browser console for errors.
- Perform a quick regression test.

Never assume deployment equals success.

Always verify.

---

# Updating Local Repository

If another machine or engineer has pushed changes:

```

git pull origin main

```

Resolve conflicts before continuing development.

---

# Recovering From Another Machine

If local work becomes inconsistent:

1. Backup current project.
2. Clone a clean copy.
3. Compare differences.
4. Restore missing work.
5. Commit.
6. Push.

Never overwrite work without a backup.

---

# Definition of Done

A task is complete only when:

✅ Feature works

✅ No regressions found

✅ Documentation updated (if needed)

✅ Code reviewed

✅ Git status clean

✅ Commit created

✅ Changes pushed

✅ Production verified

---

# Documentation Decision Guide

Update documentation when introducing:

- new architecture
- new workflow
- new engineering principles
- new domain concepts
- new user workflows

Documentation is usually unnecessary for:

- typo fixes
- spacing adjustments
- color changes
- CSS refinements
- internal refactoring

unless those changes alter user behavior.

---

# Engineering Principles

Prefer:

- clarity over cleverness
- maintainability over shortcuts
- architecture over patches
- reusable solutions over duplication
- documented decisions over remembered decisions

---

# AI Collaboration Workflow

When working with AI:

1. Describe the objective clearly.
2. Request architectural review first.
3. Review proposed implementation.
4. Implement incrementally.
5. Test after every milestone.
6. Update documentation before closing the session.

AI is treated as an engineering collaborator—not an autopilot.

---

# Release Checklist

Before considering a version complete:

- Features implemented
- Tests completed
- Documentation updated
- Changelog updated
- Build passes
- Production verified
- GitHub synchronized
- Vercel deployment successful

Only then should a version be considered stable.

---

# Long-Term Goal

PipDoctor should remain understandable by a new engineer years from now.

Good engineering is measured not only by working software, but by software that can continue to evolve safely.
