# 10 — Repository Guidelines

## Purpose of this document
Covers Git/version-control practices for this project. **Status: TBC** — no
Git repository has been set up as part of this work so far. This document
gives recommendations for when one is created, rather than describing an
existing setup.

---

## Current status

**To Be Confirmed (TBC).** The project currently exists as a folder of
files with no `.git` directory, no commit history, and no remote repository
(no GitHub/GitLab/etc.). A `.gitignore` file does exist (it excludes
`node_modules`, `dist`, and `.env`), suggesting Git usage was anticipated,
but a repository was never actually initialized during development.

## Recommended setup, when ready

```bash
cd pipdoctor
git init
git add .
git commit -m "Initial commit: PipDoctor v1"
```

Then create a remote repository (e.g. on GitHub) and push:
```bash
git remote add origin <your-repo-url>
git push -u origin main
```

## Recommended branching strategy

Given this is a single-developer personal project, a simple approach is
enough — no need for a heavyweight strategy like GitFlow:

- `main` — always in a working, runnable state
- Short-lived feature branches (e.g. `add-multi-timeframe-trend`) for
  anything larger than a one-file tweak, merged back into `main` when done

## Recommended commit conventions

Given the style of work so far (one clearly-scoped feature or fix per
change), **Conventional Commits** would fit well and cost little to adopt:

```
feat: add real chart pattern detection
fix: correct SVG paint order so pattern overlay isn't hidden behind candles
docs: add full documentation package
chore: remove stray debug script
```

## Release process / versioning

Not currently applicable — `package.json` is fixed at `"version": "0.1.0"`.
If this project is ever distributed or deployed for others to use,
[Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`) is the
standard recommendation: bump `PATCH` for bug fixes, `MINOR` for new
backward-compatible features (like Journal or Backtest were), `MAJOR` for
breaking changes.

## Tags

TBC — not applicable until a release process exists.

## What to explicitly avoid committing

- `.env` (already covered by `.gitignore`) — contains your personal Twelve
  Data API key
- `node_modules/` and `dist/` (already covered by `.gitignore`)
