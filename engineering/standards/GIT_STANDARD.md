# GIT_STANDARD.md

**Status:** Reconstructed from actual git history (`git log`), `WORKFLOW.md`, and
`AI_ENGINEERING_PROTOCOL.md`.
**Reconstruction note:** This file was found empty during Engineering Session #12. Where
the repository's actual commit history differs from what `WORKFLOW.md` and
`AI_ENGINEERING_PROTOCOL.md` describe as ideal practice, that gap is documented directly
below rather than papered over.

---

## Purpose

`WORKFLOW.md` already describes the general engineering cycle (plan → implement → test →
document → commit → push → deploy → verify) and gives example commit messages.
`AI_ENGINEERING_PROTOCOL.md` already specifies that proposed changes should list Modified /
Added / Deleted files and a suggested commit message. This document covers what those two
don't: **what the actual git history looks like today, and where practice and stated ideal
currently diverge.**

## Repository Facts (as of Session #12)

- Single branch: `main`. No feature branches exist (`git branch -a` shows only `main` and
  its remote tracking ref).
- No git tags exist — there is no tag-based release marker anywhere in history.
- Remote: `git@github.com:arnoldbiliran-svg/pipdoctor.git`, over SSH, matching
  `AI_ENGINEERING_PROTOCOL.md`'s statement that SSH authentication is configured.
- Four commits total exist in history:
  1. `a5de329` — "Initial commit: PipDoctor"
  2. `6e18cb2` — "Engineering Session: journal integrity, UI refinements, documentation and architecture updates"
  3. `5986bbe` — "Establish engineering documentation framework"
  4. `520c7c7` — "Add AI engineering collaboration protocol"

## Commit Message Style (as actually practiced)

Real commit messages are short, Title Case, and describe the overall theme of the session
rather than a single atomic change — e.g. commit `6e18cb2` bundles journal integrity fixes,
UI refinements, and documentation/architecture updates into one commit and one message.
`WORKFLOW.md`'s example messages (`"Add opportunity identity engine"`,
`"Introduce journal trust scoring"`) describe single, narrow changes — but no commit in the
actual history is that narrow. **This is a real, current tension, not a resolved
convention:** the stated ideal is atomic, single-purpose commits with descriptive messages;
actual practice so far has been large, session-scoped commits with a summary message. This
standard records both rather than pretending only one is true.

## Deployment Flow (as configured)

Confirmed by `AI_ENGINEERING_PROTOCOL.md` and consistent with the single-branch setup: a
push to `main` triggers an automatic Vercel production deployment. No manual deployment
step, no staging branch, and no pull-request gate exists between a local commit and
production. This means every commit to `main` is, in effect, a production release the
moment it's pushed.

## Rules Going Forward (derived, not invented)

1. **Continue committing to `main` directly** — this matches the existing setup (no
   branch-protection or PR workflow exists to require otherwise). If that changes, this
   document must be updated before it's treated as standard.
2. **Before committing:** run `git status` and `git diff` to review changes in full —
   already stated in `WORKFLOW.md`; repeated here because it's the one step that prevents
   pushing directly to a production-deploying branch by accident.
3. **Commit messages should name the actual scope of the change.** If a commit bundles
   multiple concerns (as `6e18cb2` did), the message should say so plainly, rather than
   implying a single narrow change occurred.
4. **Every push to `main` is a production deploy.** Treat `npm run build` succeeding
   locally as a precondition for pushing, not an optional check — there is no CI gate
   between push and production to catch a broken build.

## What Cannot Be Honestly Derived (Unresolved)

- **No branching strategy exists.** Whether feature branches, PRs, or any review gate
  should be introduced before `main` grows more contributors or more frequent releases is
  an open question, not a documented policy.
- **No versioning scheme is in practice.** `package.json` has stayed at `"version": "0.1.0"`
  across all four commits; no tag has ever been created. `VERSIONING.md`
  (`engineering/releases/`) is itself empty — a real versioning policy has not yet been
  designed or practiced, and this document should not invent one on its behalf.
- **No commit message prefix/type convention** (e.g. Conventional Commits' `feat:`, `fix:`)
  is used anywhere in history — none should be assumed or introduced without a decision to
  do so.
