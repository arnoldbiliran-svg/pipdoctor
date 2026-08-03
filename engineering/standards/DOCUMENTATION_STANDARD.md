# DOCUMENTATION_STANDARD.md

**Status:** Reconstructed from the repository as it exists today.
**Reconstruction note:** This file was found empty during Engineering Session #12. It
documents the documentation structure and ADR conventions actually in use, and how they
relate to `WORKFLOW.md`'s existing "Documentation Review" / "Documentation Update" steps
rather than duplicating them.

---

## Purpose

`WORKFLOW.md` already establishes *when* documentation must be updated (new architecture,
new domain concepts, changed workflows) and *when* it usually doesn't need to be (typos,
spacing, CSS-only changes). This document doesn't repeat that — it covers something
`WORKFLOW.md` doesn't: **where each kind of documentation lives, what each document is for,
and the format each one should follow.**

## Documentation Map (as implemented)

| Location | Purpose | Audience |
|---|---|---|
| `docs/PRODUCT_VISION.md`, `docs/NORTH_STAR.md` | What PipDoctor is and why; the five capabilities; product principles | Anyone joining the project |
| `engineering/AI_ENGINEERING_PROTOCOL.md` | How an AI collaborator should behave in this repository | AI engineering sessions specifically |
| `engineering/WORKFLOW.md` | The standard human/AI engineering cycle (plan → review docs → implement → test → document → commit → push → deploy → verify) | Every engineering session |
| `engineering/bootstrap/*` | Point-in-time project state: `README_FIRST`, `CURRENT_STATE`, `ROADMAP`, `SESSION_HISTORY`, `ENGINEERING_BRIEF`, `HANDOVER_CHECKLIST`, `DOMAIN_MODEL` | Onboarding a new session or a new engineer |
| `engineering/architecture/*` | ADRs (`ADR-NNN Title.md`) plus `COMPONENTS.md`, `DATA_FLOW.md`, `DOMAIN_MODEL.md` | Recording *why* a specific design decision was made |
| `engineering/incidents/*` | Engineering Incident records (`EI-NNN Title.md`) — regressions or losses discovered after the fact, where nothing was decided (contrast with an ADR) but something previously working or previously recorded stopped being true. Added following `EI-001`. | Anyone investigating why documented/expected behavior doesn't match the running application |
| `engineering/standards/*` | This file and its siblings — durable engineering rules that don't change session to session | Every contributor |
| `engineering/releases/*` | `DEPLOYMENT.md`, `RELEASE_PROCESS.md`, `VERSIONING.md` — currently empty; see Open Questions | Release-time reference |

## ADR Convention (as re-established this session)

Each ADR lives at `engineering/architecture/ADR-NNN Title.md` — one file per decision, title
in the filename, sequential numbering. Every ADR should contain, in this order:

1. **Status** — including whether it's an original decision or a reconstruction, and what
   source material it was derived from if reconstructed.
2. **Context** — the problem the decision responds to.
3. **Decision** — what was actually built, described precisely enough to be checked against
   the code.
4. **Responsibilities** — what the capability owns, and what it explicitly does not own.
5. **Current / Future Consumers** — what already depends on it, and what is expected to
   depend on it later.
6. **Rationale** — why this design, referencing PipDoctor's engineering principles
   (Reality over Theory, Smallest Meaningful Increment, Canonicalize at the Boundary) where
   they apply.
7. **Consequences** — including honest tension with the stated Product Vision where it
   exists, rather than smoothing it over.
8. **Alternatives Considered** — or an explicit statement that none are on record.
9. **Open Questions / Future Considerations** — unresolved design questions, stated as
   questions, not silently decided.

This structure was applied uniformly to `ADR-001` through `ADR-005` during Session #12 and
should be used for any new ADR going forward.

## Session History Convention

`engineering/bootstrap/SESSION_HISTORY.md` is the append-only running log of engineering
sessions. Each entry documents what was reviewed, what was decided, and what was explicitly
deferred. `CURRENT_STATE.md` is the point-in-time snapshot derived from it — the two should
never contradict each other; if they do (as `opportunitySimilarity.js` demonstrated this
session), that is a defect to flag, not a detail to quietly reconcile in only one place.

## Documentation Is Part Of The Implementation

Per `AI_ENGINEERING_PROTOCOL.md`, documentation updates are not optional follow-up work —
they are part of what makes a change complete. A change that introduces a new domain concept
without a corresponding ADR or bootstrap update is not finished, even if the code works.

## What Cannot Be Honestly Derived (Unresolved)

- **`COMPONENTS.md` and `DATA_FLOW.md`** (`engineering/architecture/`) remain empty. Unlike
  the five ADRs, these were not reconstructed this session because they were out of this
  session's scope — they describe the system's component graph and data flow, not a single
  decision, and deserve their own dedicated pass.
- **`engineering/releases/*` (`DEPLOYMENT.md`, `RELEASE_PROCESS.md`, `VERSIONING.md`)** are
  also empty. `GIT_STANDARD.md` documents what can honestly be derived from git history
  about deployment; a real release process and versioning scheme have not yet been
  practiced (see `GIT_STANDARD.md`'s Open Questions) and should not be invented here.
- There is no documented standard for *how detailed* a bootstrap document's session entry
  should be — `SESSION_HISTORY.md`'s existing entries vary in length and detail, and no
  minimum bar is established.
