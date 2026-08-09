# scripts/ — the PipDoctor Developer Toolkit (PDT)

**Status:** Introduced Engineering Session #15 (`start-pipdoctor`, `verify-pipdoctor`,
`status-pipdoctor`). Extended and standardized on Bash in Session #17
(`checkpoint-pipdoctor`, `restore-pipdoctor`, `scripts/lib/common.sh`). See
`engineering/standards/GIT_STANDARD.md` for the full rationale and
`engineering/bootstrap/SESSION_HISTORY.md` for the session narratives.

This file was referenced by `GIT_STANDARD.md` since Session #15 ("one-time setup... documented
in `scripts/README.md`") but never actually created until Session #17 — the same
documentation-references-something-missing pattern this project has caught twice before
(`ADR-007`, `EI-001`). Recorded here plainly rather than silently backfilled without a note.

## The five tools

| Script | Does it start/modify anything? | Purpose |
|---|---|---|
| `start-pipdoctor` | Starts the dev server (after checks pass) | The canonical engineering entry point — use instead of `npm run dev` |
| `verify-pipdoctor` | No — read-only, but runs a real build | "Is this repository healthy?" Run before every commit (`GIT_STANDARD.md` rule 2). Non-zero exit on genuine failure. |
| `status-pipdoctor` | No — read-only, never builds | Quick engineering dashboard: branch, commit, working tree, latest ADR/incident/checkpoint. Faster than `verify-pipdoctor` because it skips the build. |
| `checkpoint-pipdoctor [name]` | Creates files under `../PipDoctor-Checkpoints/`, nothing inside the repo | Archives the current project state (zip + git history + git status + notes). Verifies the archive's own integrity (no delivery manifest, no `node_modules`/`dist`, inside `pipdoctor.zip`) before reporting success, and removes an incomplete checkpoint if that check ever fails. Never commits, never pushes. |
| `restore-pipdoctor` | Yes — see below | Restores a previous checkpoint. Always backs up current state first; asks explicit confirmation before any in-place overwrite. |

All five resolve their own location and never depend on your current working directory — run
them from anywhere once `scripts/` is on `PATH` (see below), or invoke them directly as
`./scripts/start-pipdoctor` etc. from the repo root.

## One-time setup: adding `scripts/` to `PATH`

Add this line to your shell profile (`~/.bashrc`, `~/.zshrc`, or equivalent), replacing the path
with your actual clone location:

```bash
export PATH="$PATH:/path/to/pipdoctor/scripts"
```

Reload your shell (`source ~/.bashrc` or open a new terminal), then confirm it worked:

```bash
which start-pipdoctor
# should print /path/to/pipdoctor/scripts/start-pipdoctor
```

Without this step, run the tools by relative path from the repo root instead
(`./scripts/verify-pipdoctor`), which works identically.

## `restore-pipdoctor` specifically — what "restores" means

By default, `restore-pipdoctor` extracts a checkpoint into a **new sibling directory**
(`../pipdoctor-restored-<timestamp>/`) rather than touching your current repository. In-place
overwrite is a separate, explicitly-confirmed choice (you must type the checkpoint's exact name
to confirm it) — never the default path. Either way, your current state is checkpointed first,
automatically, before anything is restored.

## Architecture: `scripts/lib/common.sh`

A shared Bash library, sourced (never executed directly) by all five tools, providing: repo-root
resolution, formatted output, git-state queries, and lookups for the latest ADR / Engineering
Incident / checkpoint on disk. Introduced in Session #17, superseding Session #15's original
"duplication first, abstraction second" decision — see `GIT_STANDARD.md` for why that reversal
was made on purpose rather than silently.

## Why Bash, not Node

Standardized on Bash in Session #17. `start-pipdoctor` was Bash from the start; `verify-pipdoctor`
and `status-pipdoctor` were originally Node (Session #15) and were migrated to Bash the same
session `checkpoint-pipdoctor`/`restore-pipdoctor` were added, so the whole toolkit shares one
language and one helper library rather than splitting shared concerns (repo-root resolution, git
state) across two runtimes. No script in this toolkit has a requirement Bash can't meet — none of
them do anything more complex than file-existence checks, `git` invocations, and running `npm`
commands — so no exception was needed. If a future addition to this toolkit ever has a genuine
reason to prefer Node (structured JSON handling more complex than these scripts need, for
example), document that reason here explicitly rather than mixing languages by default.

## Design principle

Favor maintainability over compactness. Avoid clever Bash. Every script here is meant to be read
and modified by whoever's working on it next — including a future engineering session that
doesn't have this one's context.
