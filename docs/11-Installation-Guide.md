# 11 — Installation Guide

## Purpose of this document
Step-by-step setup instructions, written for someone installing this for the
very first time.

---

## Prerequisites

| Requirement | Why | How to check |
|---|---|---|
| Node.js (version 18 or newer recommended) | Runs the build tool and dependency manager | `node --version` in a terminal |
| npm (comes bundled with Node.js) | Installs dependencies and runs project scripts | `npm --version` |
| A modern web browser (Chrome, Firefox, Edge) | To actually use the app | — |
| (Optional, for Live mode) A free Twelve Data account | Provides real market data | See step 4 below |

No database software, no Docker, and no other system dependencies are
required — this is a pure frontend project.

## Step 1: Get the project files

If you received this as a `.zip` file, extract it to a folder of your
choice, e.g. `~/Projects/pipdoctor`. If a Git repository exists (see
[10-Repository-Guidelines.md](./10-Repository-Guidelines.md)), clone it
instead:
```bash
git clone <repo-url> pipdoctor
cd pipdoctor
```

## Step 2: Install dependencies

From inside the project folder:
```bash
npm install
```
This reads `package.json` and downloads React, Vite, and the
`technicalindicators` library into a new `node_modules/` folder. This step
needs an internet connection but does **not** require your Twelve Data key
yet.

## Step 3: (Optional) Set up live market data

If you only want to use Demo mode, **skip this step** — the app works fully
without it. To enable real market data:

1. Sign up for a free account at https://twelvedata.com (the "Start now"
   button, not "Get a demo" or "Sign in")
2. Copy your API key from your account dashboard
3. In the project folder, create a `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Open `.env` in a text editor and replace the placeholder with your real
   key:
   ```
   VITE_TWELVE_DATA_API_KEY=your_actual_key_here
   ```

See [13-Environment-Variables.md](./13-Environment-Variables.md) for more
detail, and common mistakes to avoid here.

## Step 4: Run it

```bash
npm run dev
```
You should see output like:
```
VITE v5.4.21  ready in 120 ms
  ➜  Local:   http://localhost:5173/
```
Open that URL in your browser — **not** by double-clicking `index.html`
directly (that will not work; see
[16-Troubleshooting.md](./16-Troubleshooting.md)).

## Step 5: Verify it worked

- The app should load with the PipDoctor header, a pair selector defaulted
  to EUR/USD, and the Diagnose tab showing Vitals/Chart Read/Confluence
  Panel/Diagnosis/Prescription — all populated with demo data
- If you set up a `.env` key, click the **○ Demo** button in the header to
  switch it to **● Live** — it should fetch real data within a few seconds

## Building for real use (optional)

To produce an optimized, production-ready build:
```bash
npm run build
```
This creates a `dist/` folder containing static HTML/CSS/JS files. See
[15-Deployment-Guide.md](./15-Deployment-Guide.md) for what to do with them.

## Database / seed data

Not applicable — there is no database to create or seed. See
[06-Data-Storage.md](./06-Data-Storage.md).

## If something goes wrong

See [16-Troubleshooting.md](./16-Troubleshooting.md) for the most common
issues encountered during this project's own development (missing `.env`
file, editing `.env.example` by mistake, opening the file directly instead
of through the dev server, and a stale dev server holding onto an old port).
