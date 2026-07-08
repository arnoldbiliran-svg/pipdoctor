# 13 — Environment Variables

## Purpose of this document
Explains every environment variable used by the project — what it's for,
how to get a real value for it, and mistakes to avoid (several of which
actually happened during this project's own development).

---

## What an environment variable is, in plain terms

A small piece of configuration (often a secret, like an API key) that lives
outside your actual code, in a file that typically isn't shared or committed
to version control. This keeps secrets out of the codebase itself, and lets
different people/environments use different values without changing code.

Vite (the build tool this project uses) automatically loads variables from
a file named exactly `.env` in the project root, but **only** exposes ones
whose name starts with `VITE_` to the actual browser code — this is a
deliberate safety feature so you don't accidentally expose an unrelated
secret.

## The one variable this project uses

| Variable | Purpose | Example value |
|---|---|---|
| `VITE_TWELVE_DATA_API_KEY` | Your personal API key for the Twelve Data market-data service, used whenever Live mode fetches real candles | `1fef49edb6b94fd1a8929745786c4990` *(placeholder — never a real key)* |

## How to set it up

1. Copy the template file to a real one:
   ```bash
   cp .env.example .env
   ```
2. Open **`.env`** — not `.env.example` — in a text editor
3. Replace the placeholder with your real key:
   ```
   VITE_TWELVE_DATA_API_KEY=your_actual_key_here
   ```
4. Save, then restart `npm run dev` if it was already running (Vite only
   reads `.env` at startup, not while running)

## Mistakes to watch for (these actually happened during development)

- **Editing `.env.example` instead of `.env`.** They are two different
  files. `.env.example` is only ever a template — Vite ignores it
  completely. Check your editor's tab/title bar to confirm which file is
  actually open.
- **Forgetting to restart the dev server after creating/editing `.env`.**
  Changes won't take effect until you stop (`Ctrl+C`) and re-run
  `npm run dev`.
- **Assuming `cp .env.example .env` succeeded without checking.** If
  `.env.example` doesn't exist yet in your copy of the project (e.g. an
  incomplete file transfer), that command fails silently with a "No such
  file" error — always verify with `cat .env` afterward.

## Security note

Because this variable is prefixed `VITE_`, its value **is bundled into the
browser-visible JavaScript** — anyone using the app could find it via
browser developer tools. For a free-tier Twelve Data key, this is low-stakes
(no billing risk, just market-data read access). It would **not** be
appropriate to put a genuinely sensitive secret (a paid API key, a database
password, etc.) into a `VITE_`-prefixed variable. See
[14-Security.md](./14-Security.md) for more on this trade-off.

## Variables this project does *not* have

No database connection string, no JWT secret, no session secret — none of
these apply, since there's no backend or database (see
[05-Backend-and-Data-Layer.md](./05-Backend-and-Data-Layer.md)).
