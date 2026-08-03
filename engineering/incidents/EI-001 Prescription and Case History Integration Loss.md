# EI-001 — Unintentional Removal of Prescription Domain and Case History Integration

**Status:** Investigated.
**Type:** Engineering Incident (regression), not an Architectural Decision. Recorded separately
from `engineering/architecture/` because nothing here was decided — a previously-decided,
previously-working integration was lost without anyone deciding to remove it.
**Opened by:** Repository Restoration / Workspace Synchronization review, following
reconstruction of `ADR-007`.

---

## Title

Unintentional removal of Prescription Domain and Case History integration during the Pair
Catalog refactor (commit `40e0ad0`).

## Status

Investigated. Root cause confirmed directly against `git log`/`git show`, not inferred from
documentation. Not yet remediated — remediation is a separate future decision, not part of
this record.

## Root Cause

Regression introduced during `App.jsx` restructuring in commit `40e0ad0`
("feat: improve market data management and demo pair handling," 2026-07-29). That commit's
stated purpose — confirmed by its own commit message and its own ~213-line `CHANGELOG.md`
entry — was exclusively the Pair Catalog / Demo Diagnostic Dataset crash fix and market-data
rate limiting. While restructuring the same block of `App.jsx` that assembled the diagnosis
object and the `DiagnosisReport` props, two unrelated, already-working integrations were
deleted as a side effect and never mentioned in that commit's own documentation of itself.

## Affected Components

- **Prescription Domain** (`src/lib/prescription.js`, `buildPrescription`)
- **Case History** (`src/lib/caseHistory.js`, `buildCaseHistory`)
- **`DiagnosisReport.jsx`** — still declares and consumes a `caseHistory` prop that is now
  never supplied; the replacement prop `App.jsx` sends instead (`existingLogCount`) is not a
  parameter this component recognizes, so it is silently dropped.
- **`ADR-006` (Case History)** — states `App.jsx`/`DiagnosisReport.jsx` as current consumers;
  no longer accurate.
- **`ADR-007` (The Prescription Domain)** — reconstructed with this discrepancy already noted
  as an Open Question; this incident record is the fuller investigation of that question.
- **`CURRENT_STATE.md`** — checklist and Session #13/#15 narrative both assert integration.
- **`SESSION_HISTORY.md`** — Session #13 narrative asserts integration into `App.jsx` and
  `JournalPanel.jsx`.
- **`ROADMAP.md`** — "Prescription v1 — Implemented (Session #13)" entry states it as
  implemented without qualifying that it is not reachable from the running application.

## Timeline

| Date | Commit | Event |
|---|---|---|
| 2026-07-26 | `4179663` — "feat: add prescription workflow and expand FX live pair support" | `src/lib/prescription.js` added. `App.jsx` diff confirmed to genuinely import `buildPrescription` and set `prescription: buildPrescription(diagnosis)`. Integration real and working as of this commit. |
| 2026-07-29 | `40e0ad0` — "feat: improve market data management and demo pair handling" | Same commit: (a) fixes the Pair Catalog crash — the commit's entire stated scope; (b) removes `buildCaseHistory`/`buildPrescription` imports and usage from `App.jsx`, replaces `caseHistory={caseHistory}` with `existingLogCount={existingMatches.length}` on `DiagnosisReport`, which does not declare that prop; (c) rewrites `CURRENT_STATE.md` (+286 lines), `SESSION_HISTORY.md` (+210 lines), `ROADMAP.md` (+69 lines) in the same commit, continuing to assert both integrations without re-checking them against (b). |
| Unknown | — | `engineering/architecture/ADR-007 The Prescription Domain.md` itself goes missing from the repository at some point after being referenced as Accepted. Cause and timing not established by this investigation — see Open Questions. |
| Recent | — | Workspace synchronization review (this session) detects `ADR-007` missing, reconstructs it from surviving cross-references and the current implementation, and surfaces this integration gap as an Open Question during reconstruction — prompting this incident record. |

## Evidence

- **Commit `4179663` implemented the feature.** `git show 4179663 -- src/App.jsx` shows
  `+import { buildPrescription } from "./lib/prescription.js";` and
  `+      prescription: buildPrescription(diagnosis),` both added and present in that commit's
  diff.
- **Commit `40e0ad0` removed it without documenting the change.** `git show 40e0ad0 -- src/App.jsx`
  shows both `buildCaseHistory` and `buildPrescription` imports removed
  (`-import { buildCaseHistory } from "./lib/caseHistory.js";`,
  `-import { buildPrescription } from "./lib/prescription.js";`), the `caseHistory` `useMemo`
  computation deleted, and `prescription: buildPrescription(diagnosis),` deleted from the
  object literal it was part of. None of this appears in that commit's own `CHANGELOG.md`
  entry, which documents the Pair Catalog fix in detail and says nothing about Prescription or
  Case History.
- **Current code confirms integrations no longer exist.** `grep -rn "buildPrescription"
  src/` and `grep -rn "buildCaseHistory" src/` each return only the function's own definition
  file — zero importers anywhere else in `src/`, as of the current working tree.
  `DiagnosisReport.jsx`'s function signature remains
  `({ diagnosis, onLog, onViewJournal, caseHistory = null })`; `App.jsx` no longer passes
  `caseHistory` at all, so this defaults to `null` on every render, which makes
  `existingLogCount` (computed internally from `caseHistory?.events.length ?? 0`) always `0`
  and the "already logged N times" / confidence-trend note permanently unreachable —
  independent of how many times a setup has actually been re-logged.
- **History is linear.** `git log --graph --oneline --all` shows no merge commits between
  `4179663` and `40e0ad0` — this was not a lost merge or conflict-resolution artifact; it is a
  direct, single-author, single-commit deletion.

## Impact

- A trader using the current application receives no structured Prescription snapshot in the
  Journal and no confidence-trend / repeat-log indicator on the Diagnose tab, despite three
  separate documents (`CURRENT_STATE.md`, `SESSION_HISTORY.md`, `ROADMAP.md`) stating both are
  live.
- Any future engineering session trusting those documents at face value (as this project's own
  `WORKFLOW.md` instructs — "Documentation is the source of truth") would reasonably believe
  both capabilities are already delivering value to users. They are not.
- No test coverage exists for either module (no `.test.js` files anywhere in the repository),
  so this class of regression would not have been caught automatically even if tests had been
  run as part of commit `40e0ad0`.

## Explicitly Not Part Of This Record

- **Remediation.** Whether to re-wire the integrations, and how (including the open question of
  whether pre-regression Journal entries should receive a backfilled Prescription or none at
  all), is a separate future engineering decision, not resolved here.
- **Correcting `CURRENT_STATE.md` / `SESSION_HISTORY.md` / `ROADMAP.md`'s prose.** Per this
  project's own `SESSION_HISTORY.md` convention (the Session #13 correction regarding Journal
  Entry: "recorded here plainly, not quietly fixed"), this incident is recorded as a pointer
  from those documents rather than a silent rewrite of their existing claims.

## Open Questions / Future Considerations

1. Was `ADR-007`'s file loss (as opposed to the code regression documented here, which is
   fully explained) related to the same event, or two independent failures that happened to
   surface together during this review? Not established — no commit in `git log` ever touches
   an `ADR-007` file, meaning if it was ever committed, that commit is not present in this
   repository's history at all; if it was never committed, it was lost before ever being saved
   to git, which `git log`/`git show` cannot speak to either way.
2. Should this project adopt a lightweight check (even a manual `WORKFLOW.md` step: "grep the
   diff for removed imports before committing an unrelated refactor") to catch this class of
   silent cross-feature regression earlier, given it slipped through both the commit itself and
   two subsequent sessions' (#14, #15) worth of documentation updates without detection?
3. Does this warrant re-auditing other capabilities documented as "integrated" in
   `CURRENT_STATE.md` against the actual current source, given two of them (Prescription,
   Case History) were both found silently broken in the same investigation?
