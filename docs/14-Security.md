# 14 — Security Documentation

## Purpose of this document
An honest account of the security posture of this application — what
exists, what doesn't, and why that's an acceptable trade-off given what the
app actually is.

---

## Authentication and authorization

**None exist.** There are no user accounts, no login screen, no passwords,
and no concept of "which user" any piece of data belongs to. The app
assumes one person using their own browser. This is appropriate for a
single-user personal tool and would need to be built from scratch if this
ever became a multi-user product — see
[18-Future-Roadmap.md](./18-Future-Roadmap.md).

## Password handling

Not applicable — there are no passwords anywhere in this system.

## Encryption / HTTPS

- In local development (`npm run dev`), the app is served over plain
  `http://localhost`, which is normal and expected for local dev
- If deployed publicly (see
  [15-Deployment-Guide.md](./15-Deployment-Guide.md)), it should be served
  over HTTPS — most static hosts (Vercel, Netlify, GitHub Pages) provide
  this automatically at no extra cost
- Journal data in `localStorage` is **not encrypted at rest** — it's plain
  JSON, readable by anyone with access to the browser profile or developer
  tools. Given the data involved (trade setups and outcomes, not financial
  credentials), this is a low-stakes gap, but is stated here plainly rather
  than left unmentioned.

## JWT / sessions / CSRF

Not applicable — there's no backend, no login, and no server-side session
state for any of these to protect.

## XSS (Cross-Site Scripting) protection

React escapes rendered content by default, which is the main practical
protection against XSS for a project like this. The codebase does not use
`dangerouslySetInnerHTML` anywhere, which is the main way React apps
typically open themselves up to XSS — this was confirmed by inspection
during this documentation review.

## SQL injection prevention

Not applicable — there is no SQL database (see
[06-Data-Storage.md](./06-Data-Storage.md)).

## Secrets management

The one secret this project has — the Twelve Data API key — is handled as
follows:
- Stored in a local `.env` file, excluded from version control via
  `.gitignore`
- **However:** because it's exposed to the browser (a `VITE_`-prefixed
  variable, by necessity, since the fetch happens client-side), it is
  visible to anyone who opens browser developer tools while using the app.
  This is a deliberate, documented trade-off — acceptable for a free-tier,
  low-privilege, personal API key, but this pattern **should not** be
  repeated for any future, more sensitive credential without adding a real
  backend to proxy the request server-side instead. See
  [05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md).

## API security

The only external API call this app makes is to Twelve Data's public,
read-only market-data endpoint, authenticated by the (browser-visible) API
key described above. There is no write access to anything external, and no
other third-party API is called.

## Summary table

| Concern | Status |
|---|---|
| Authentication | N/A — no user accounts |
| Authorization | N/A |
| Password storage | N/A |
| Data encryption at rest | Not encrypted (localStorage journal) |
| HTTPS | Depends on deployment; recommended if ever hosted publicly |
| CSRF | N/A — no server-side sessions |
| XSS | Mitigated by React's default escaping; no unsafe HTML injection in the codebase |
| SQL injection | N/A — no SQL database |
| Secret exposure | The Twelve Data key is visible client-side by design — acceptable for its free-tier, low-privilege nature only |
