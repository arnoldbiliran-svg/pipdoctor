# 05 — Backend and Data Layer

## Purpose of this document
Most software documentation templates assume a backend server exists. This
document explains, clearly, that **PipDoctor does not have one** — and what
runs in its place.

---

## There is no backend server

PipDoctor has no Node.js/Python/etc. server process, no API framework
(no Express, no FastAPI, no Django), no server-side authentication, no
server-side logging, and no middleware layer. Every request in the app is
one of:

1. A request from the user's own browser directly to the Twelve Data API
   (a third party, not something this project runs)
2. A read/write to the browser's own `localStorage` (not a network request
   at all)

```mermaid
graph LR
    subgraph "What a typical web app has"
        Browser1[Browser] -->|API calls| Server[Your backend server]
        Server -->|queries| DB[(Database)]
    end
    subgraph "What PipDoctor actually has"
        Browser2[Browser] -->|direct fetch| Twelve[Twelve Data API]
        Browser2 -->|read/write| LS[(localStorage)]
    end
```

## Why this is a reasonable choice here

- Twelve Data's free tier is explicitly usable from client-side JavaScript
  (no server-side secret is required to keep safe — see
  [14-Security.md](./14-Security.md) for the nuance on API key exposure)
- The only data that needs to persist between visits (the trade journal) is
  small, personal, and doesn't need multi-device sync, complex queries, or
  backups — a browser's local storage is sufficient
- This is a single-user personal tool, not a multi-tenant product; there's no
  "other users' data" to protect from each other

## What plays the role of "backend logic"

All the calculation that a backend might normally do — fetching data,
computing indicators, scoring signals, running the backtest — happens in
plain JavaScript functions that execute in the user's own browser, primarily
in `src/analysis/`. See
[09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md) for how each
piece works.

## If a real backend is ever added

This would become necessary if the project ever needed to:
- Support multiple users with private accounts
- Hide the Twelve Data API key from the browser entirely (currently it's
  visible to anyone who opens browser dev tools — acceptable for a free-tier
  personal key, not acceptable for a paid/rate-limited production key)
- Store journal data centrally instead of per-browser
- Run the backtest engine over much larger datasets than a browser should
  reasonably handle

See [18-Future-Roadmap.md](./18-Future-Roadmap.md) for a sketch of what that
would look like. As of this writing, none of this is built, and the sections
below are marked accordingly.

## Backend section status

| Requested topic | Status |
|---|---|
| Server architecture | N/A — no server |
| API structure (internal) | N/A — see [07-API-Documentation.md](./07-API-Documentation.md) for the external API instead |
| Controllers / Services | N/A |
| Middleware | N/A |
| Authentication / Authorization | N/A — see [14-Security.md](./14-Security.md) |
| Logging | Only `console.error`/`console.log` calls in a few places for local debugging; no centralized or persisted logging |
| Error handling | Handled per-function with try/catch; see [09-Source-Code-Walkthrough.md](./09-Source-Code-Walkthrough.md) |
| Scheduling / Queue processing | N/A |
| Rate limiting | Handled client-side only, as a 60-second cache per pair in `useLiveMarketData.js`, to stay within Twelve Data's free-tier limits — not true server-side rate limiting |
