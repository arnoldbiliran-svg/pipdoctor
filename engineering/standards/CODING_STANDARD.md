# CODING_STANDARD.md

**Status:** Reconstructed from the repository as it exists today.
**Reconstruction note:** This file was found empty during Engineering Session #12. Every
rule below is derived from an observed, repeated pattern in `src/`, not invented. Where no
consistent pattern exists, that is stated explicitly rather than filled in with generic
advice.

---

## Purpose

This document captures the coding conventions PipDoctor's source already follows, so future
contributions — human or AI — stay consistent with what's there rather than introducing a
second style alongside it.

## Folder Organization (as implemented)

The `src/` tree separates code by *role*, and each folder has a distinct, observed
responsibility:

| Folder | Contains | Naming |
|---|---|---|
| `src/components/` | React UI components | `PascalCase.jsx` |
| `src/hooks/` | React hooks | `useX.js`, camelCase |
| `src/lib/` | Small, pure domain-concept modules (Identity, Signature, Lookup, Similarity) | camelCase |
| `src/analysis/` | Market/technical analysis and journal statistics (indicators, patterns, news risk, trust, outcome recording, backtesting) | camelCase |
| `src/engine/` | Orchestration — combines `analysis/` output into a Diagnosis | camelCase |
| `src/data/` | Static demo data and external data-fetch clients | camelCase |

This separation is consistent across all 30 files currently in `src/` — there are no
exceptions to check against.

## Module Header Comments

Modules in `src/lib/` and several in `src/analysis/` open with a comment stating the single
question the module answers, and explicitly listing what it does **not** do. For example,
`opportunityLookup.js` opens by stating it answers "Has this Opportunity Identity already
been logged?" and explicitly excludes similarity matching and case matching from its scope.
`journalTrust.js` follows the same pattern with a JSDoc-style `/** */` block.

This is a real, repeated convention: **new domain-concept modules should open with a comment
naming the one question they answer, and naming what they deliberately leave to other
modules.** This is what made the ADR reconstruction possible in the first place — the code
already documented its own boundaries.

Lighter, non-domain utility files (e.g. `src/analysis/indicators.js`) use a shorter `//`
comment instead of a full JSDoc block, explaining *why* the wrapper exists rather than
restating what the code does.

## Comments Explain "Why," Not "What"

Every non-trivial comment found in the codebase explains a decision or a non-obvious risk,
not the mechanics of the line itself. Examples actually in the code:

- `twelveDataClient.js` explains *why* `timezone=UTC` is required (to avoid a silent
  multi-hour mismatch against journal timestamps), and points to the exact file where the
  mismatch would bite (`checkOutcome.js`).
- `buildLivePair.js` explains *why* volume is a permanent placeholder for spot FX, and *why*
  a chart pattern only counts toward confidence when confirmed and direction-agreeing.
- `diagnosticEngine.js` explains that its confluence weights are "illustrative starting
  points," not a finished, validated scoring model.

**Rule:** a comment should justify a decision, flag a risk, or explain a non-obvious
constraint. It should not restate what the next line of code already says.

## Function & Export Style

- Exported functions use named `export function` declarations (domain modules) or
  `export default function ComponentName(...)` (components) — arrow-function exports do not
  appear anywhere in `src/`.
- Small private helpers inside a file may be plain `function` declarations
  (e.g. `trendClass`, `momentumWidth` in `VitalsPanel.jsx`) rather than arrow consts.
- Double-quoted strings are used consistently throughout.
- Domain objects returned from pure functions are frozen where immutability matters
  (`Object.freeze` in `opportunitySignature.js`) — this appears once, not consistently
  elsewhere, so it should be treated as a pattern to apply *when a value is meant to be
  compared or shared*, not a blanket rule for every returned object.

## Error Handling

Where a module can fail in a way the caller needs to distinguish, a dedicated `Error`
subclass is used, carrying a `.code`: see `MarketDataError` in `twelveDataClient.js`
(`NO_API_KEY`, `NETWORK`, `EMPTY`, `API_ERROR`). This is the only custom error class in the
codebase. **Rule, extrapolated from this one example:** when a module has more than one
distinct failure mode a caller might need to branch on, prefer a named `Error` subclass with
a `.code` over throwing plain strings or a generic `Error`.

## What Cannot Be Honestly Derived (Unresolved)

The following are **not** established practice in this repository, and should not be
presented as if they were:

- **No linter or formatter is configured.** There is no `.eslintrc*`, no `.prettierrc*`, no
  `.editorconfig`. Consistency so far has been maintained by hand, not enforced by tooling.
  Whether to introduce one is an open decision, not a standard.
- **No automated test suite exists.** `package.json` has no test script and no test
  framework in its dependencies. `WORKFLOW.md`'s "Testing" step (UI behavior, business
  logic, regression, edge cases) is currently performed manually, not automatically. This
  standard should not claim tests are "run" as part of Definition of Done until an actual
  test framework and script exist.
- **No component-level code splitting or lazy-loading pattern** exists to derive a rule
  from — the app is small enough that this hasn't come up yet.
