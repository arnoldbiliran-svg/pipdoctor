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
2. **Before committing, run `verify-pipdoctor`** (see below) rather than manually running
   `git status`, `git diff`, and `npm run build` as separate steps — it runs all of them
   together and gives one clear pass/fail answer.
3. **Commit messages should name the actual scope of the change.** If a commit bundles
   multiple concerns (as `6e18cb2` did), the message should say so plainly, rather than
   implying a single narrow change occurred.
4. **Every push to `main` is a production deploy.** `verify-pipdoctor` succeeding locally is
   a precondition for pushing, not an optional check — there is no CI gate between push and
   production to catch a broken build.

## PipDoctor Developer Toolkit (PDT)

**Status:** Introduced Engineering Session #15 (`start-pipdoctor`, `verify-pipdoctor`,
`status-pipdoctor`). Extended Engineering Session #17 (`checkpoint-pipdoctor`,
`restore-pipdoctor`, `scripts/lib/common.sh`). Classified explicitly as engineering
infrastructure, not a product capability — no ADR, no `ROADMAP.md` entry. Documented here
because its most binding rule is a git-workflow rule (item 2, above).

Five scripts under `scripts/`, all Bash, all sourcing a shared helper library:

- **`start-pipdoctor`** — the canonical engineering entry point. Checks dependencies and
  `.env`, reports git state, runs a production build, and **refuses to launch the dev server
  if the build fails.** This is a deliberate trade-off (a few seconds of startup cost) in
  favor of catching a broken build immediately rather than partway through a session.
- **`verify-pipdoctor`** — answers "is this repository healthy?" Same checks as `start`,
  plus documentation/engineering folder integrity and a production build, with a non-zero
  exit code if anything genuinely fails. This is what rule 2 above refers to.
- **`status-pipdoctor`** — pure, read-only inspection. Never modifies, starts, or builds
  anything. Reports branch, commit, working-tree counts, and the latest ADR / Engineering
  Incident / checkpoint on disk. This is also what a separately-proposed "engineering-console"
  tool would have been — folded into `status-pipdoctor` rather than shipped as a second
  script with the same non-launching, read-only scope, since the two would otherwise have
  duplicated the same git-state logic. See `SESSION_HISTORY.md` Session #17.
- **`checkpoint-pipdoctor [name]`** — archives the current project state (a zip including
  `.git` history but excluding `node_modules`/`dist`/`HANDOFF_MANIFEST.md`, plus
  `git-history.txt`, `git-status.txt`, and an auto-populated `NOTES.md`) under
  `../PipDoctor-Checkpoints/`. Verifies the archive's own contents before reporting success —
  removes an incomplete checkpoint automatically if `HANDOFF_MANIFEST.md`, `node_modules/`, or
  `dist/` are ever found inside `pipdoctor.zip` (Session #20, after two real incidents where a
  delivery manifest written to the repo root before checkpointing was archived along with it —
  see that session's entry). Never commits, never pushes — archiving only. Automates the manual
  checkpoint process (zip + a handoff manifest) used repeatedly across earlier engineering
  sessions in this project.
- **`restore-pipdoctor`** — restores a checkpoint. Always backs up the current state first
  (by calling `checkpoint-pipdoctor` on it), then defaults to restoring into a **new sibling
  directory**, never overwriting the current repository in place without an explicit,
  typed confirmation of the checkpoint name. Installs dependencies and runs
  `verify-pipdoctor` against the restored copy before reporting success.

**Going forward, both human and AI collaborators should prefer these over the equivalent raw
commands** — `start-pipdoctor` instead of `npm run dev`, `verify-pipdoctor` instead of
`npm run build` as a correctness check. This gives the project one consistent, improvable
workflow rather than everyone (or every session) invoking the underlying tools slightly
differently.

### Shared library: `scripts/lib/common.sh`

Session #15 deliberately rejected a shared helper module across the original three scripts —
*"duplication is accepted until it's actually demonstrated, not pre-emptively abstracted
away,"* with an explicit instruction to extract one only once real duplication pain showed up.

Session #17 **superseded that decision on purpose, not silently**: with the toolkit growing to
five scripts — two of them (`checkpoint`, `restore`) needing the same repo-root resolution and
git-state logic as the original three, *plus* new shared lookups (latest ADR, latest Engineering
Incident, latest checkpoint) that didn't exist as a concern in Session #15 — the originally-named
trigger condition ("real duplication pain") was judged to have actually arrived. `scripts/lib/
common.sh` now provides repo-root resolution, formatted output, environment/dependency checks,
git-state queries, and ADR/incident/checkpoint lookups, sourced (never executed directly) by all
five tools. See `SESSION_HISTORY.md` Session #17 for the full reasoning, not just this summary.

### Language: Bash, standardized

`start-pipdoctor` was Bash from Session #15. `verify-pipdoctor` and `status-pipdoctor` were
originally Node, and were migrated to Bash in Session #17 alongside the two new scripts, so the
whole toolkit now shares one language and one helper library. No script in this toolkit has ever
needed more than file-existence checks, `git` invocations, and running `npm` commands — nothing
here has a genuine technical requirement for Node over Bash, so no exception was carried
forward. If a future addition to this toolkit has a real reason to prefer Node, that reason
should be written down explicitly (in `scripts/README.md`) rather than the toolkit silently
splitting languages again.

One-time setup (adding `scripts/` to `PATH`) and the full per-script reference are documented in
`scripts/README.md`, not duplicated here.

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
