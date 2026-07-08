# 12 — Runtime Commands

## Purpose of this document
Every command you'll actually run for this project, and what each one does
in plain language.

---

## `npm install`

**What it does:** Reads `package.json`, downloads React, Vite, and the
`technicalindicators` library (plus their own dependencies) into a
`node_modules/` folder, and writes/updates `package-lock.json` to lock the
exact versions used.

**When to run it:** Once after first getting the project, and again any
time `package.json`'s dependencies change.

## `npm run dev`

**What it does:** Starts Vite's local development server. It serves the app
in your browser and automatically reloads whenever you save a change to any
source file. This is what you use while actively working on or using the
app day-to-day.

**Output to expect:**
```
VITE v5.4.21  ready in 120 ms
  ➜  Local:   http://localhost:5173/
```
If port 5173 is already in use (e.g. a previous `npm run dev` is still
running in another terminal), Vite automatically tries the next port
(5174, 5175, ...) — check the printed URL rather than assuming 5173.

**Stopping it:** `Ctrl+C` in the terminal it's running in.

## `npm run build`

**What it does:** Produces an optimized, minified version of the app in a
new `dist/` folder — real files that could be uploaded to any static web
host. Unlike `npm run dev`, this doesn't start a server; it just writes
files.

**When to run it:** Before deploying, or any time you want to confirm the
app actually compiles without errors (this project's own development
process used `npm run build` after every change specifically as a
correctness check, even when not deploying).

## `npm run preview`

**What it does:** Serves the already-built `dist/` folder locally, so you
can double-check the production build actually works before deploying it
somewhere. Requires having run `npm run build` first.

## Commands *not* part of this project

- `npm test` — no test runner is configured (see
  [09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md) for the
  informal testing approach actually used instead)
- `docker compose up` — no Docker setup exists
- Any database migration command — no database exists
