# 15 — Deployment Guide

## Purpose of this document
Covers taking PipDoctor from "running on my machine via `npm run dev`" to a
real URL you can open from any device, anywhere.

**Chosen approach:** deploy the app as a static site to Vercel and/or
Render. The Journal deliberately stays per-device (browser `localStorage`)
rather than syncing across devices — that would require adding a real
backend and login system, which was explicitly decided against in favor of
speed and simplicity. See
[06-Data-Storage.md](./06-Data-Storage.md) for what that trade-off means in
practice, and [18-Future-Roadmap.md](./18-Future-Roadmap.md) if that's ever
revisited.

---

## Prerequisite: get the code into a Git repository

Both Vercel and Render deploy from a connected Git repository (GitHub,
typically). See [10-Repository-Guidelines.md](./10-Repository-Guidelines.md)
for more detail. Quick version:

```bash
cd pipdoctor
git init
git add .
git commit -m "Initial commit: PipDoctor"
```

Create a new empty repository on [github.com](https://github.com) (skip the
README/license — you already have files), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/pipdoctor.git
git branch -M main
git push -u origin main
```

`.gitignore` already excludes `node_modules`, `dist`, and `.env` — your API
key will never be pushed.

## Deploying to Vercel

1. Go to [vercel.com](https://vercel.com), sign in with GitHub
2. **Add New → Project**, select your `pipdoctor` repository
3. Vercel auto-detects Vite — build command `vite build` and output
   directory `dist` are filled in automatically, no changes needed
4. Expand **Environment Variables** before deploying, and add:
   - Key: `VITE_TWELVE_DATA_API_KEY`
   - Value: your real Twelve Data key
5. Click **Deploy**

Result: a live URL like `pipdoctor.vercel.app`. Every future `git push` to
`main` triggers an automatic redeploy.

## Deploying to Render

1. Go to [render.com](https://render.com), sign in with GitHub
2. Dashboard → **New → Static Site**
3. Connect and select your `pipdoctor` repository
4. Set:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
5. Under **Advanced → Add Environment Variable**:
   - Key: `VITE_TWELVE_DATA_API_KEY`
   - Value: your real Twelve Data key
6. Click **Create Static Site**

Result: a live URL like `pipdoctor.onrender.com`, also auto-redeploying on
push.

## Why no extra configuration is needed on either platform

PipDoctor has no client-side routing (no React Router — the Diagnose/
Journal/Backtest tabs are a `useState` switch, not URL changes), so neither
platform needs the SPA-fallback rewrite rule that a typical React Router
app would require. It's genuinely push-and-deploy for both.

## Verifying it worked

- Open the deployed URL on your phone, a different laptop, anywhere —
  the app itself should load and work identically to local dev
- Toggle **Live** mode and confirm real data fetches (proves the
  environment variable was set correctly on that platform)
- Log a setup in the Journal, then open the same URL on a *different*
  device — you should **not** see that entry there. That's expected, not a
  bug: it confirms the Journal is correctly per-device, as chosen above.

## Docker

Not used, and not necessary for a static frontend app like this — Docker's
main value is consistent runtime environments for backend servers and
databases, neither of which exist here.

## Domain setup / SSL / reverse proxy / scaling

Both Vercel and Render provide automatic HTTPS and a free subdomain
(`*.vercel.app` / `*.onrender.com`) with no configuration. A custom domain
can be attached later via each platform's dashboard if wanted — not
required to have a working public URL. No reverse proxy or scaling
configuration is needed at this project's scale.

## Monitoring

Not set up. Both platforms include basic deploy-success/failure
notifications by default; their optional analytics add-ons (free tiers
exist on both) would be enough visibility if ever wanted, without adding
real infrastructure.

## Rollbacks

Both Vercel and Render keep a history of previous deploys tied to Git
commits — rolling back is typically a couple of clicks in either
platform's dashboard (redeploy a previous commit), no manual process
needed.

## A note on the live API key once deployed publicly

The Twelve Data key will be visible to anyone who opens browser dev tools
on the deployed site — this is inherent to any client-side-only app
calling an API directly (see [14-Security.md](./14-Security.md)). Fine for
a free-tier, low-privilege personal key; don't reuse this pattern for a
more sensitive credential without adding a real backend proxy first.
