# 16 — Troubleshooting Guide

## Purpose of this document
Real issues that came up while building and using this project, with their
actual causes and fixes — not hypothetical ones.

---

### Symptom: Blank white page when opening the app

**Cause:** Opening `index.html` directly from disk (a `file:///...` URL in
the address bar) instead of through the Vite dev server. This project uses
ES module imports and JSX, which browsers cannot process on their own — they
need Vite's dev server to compile them on the fly.

**Solution:**
```bash
cd pipdoctor
npm run dev
```
Then open the `http://localhost:5173` URL it prints — never the `file://`
path.

**Prevention:** Always start the dev server first, and only ever access the
app through the printed `localhost` URL.

---

### Symptom: "No API key found" error, even after supposedly setting one up

**Cause (most common):** The key was pasted into `.env.example` instead of
`.env` — two different files. Vite only ever reads `.env`.

**Solution:**
```bash
cd pipdoctor
cat .env
```
If this says "No such file or directory," the real file was never created.
Fix with:
```bash
cp .env.example .env
```
then edit `.env` (verify the tab/file name in your editor) and paste your
real key in, then restart `npm run dev`.

**Prevention:** After any `.env` change, always restart the dev server —
Vite only reads it at startup — and double-check with `cat .env` that the
file actually exists and contains what you expect before assuming it's
configured.

---

### Symptom: Files referenced in documentation/instructions don't exist in your project folder

**Cause:** Drag-and-drop extraction (via a file manager/GUI) can silently
skip files — this happened specifically with hidden dotfiles like
`.env.example`, and separately with entire new source files after a
feature update.

**Solution:** Extract zips via the terminal instead, which force-overwrites
everything reliably:
```bash
cd ~/Projects
unzip -o ~/Downloads/pipdoctor.zip -d ~/Projects
```
Then verify specific files landed:
```bash
ls ~/Projects/pipdoctor/src/analysis/chartPatterns.js
```

**Prevention:** Always verify with `ls` after extracting an update, before
assuming new features are present.

---

### Symptom: "Port 5173 is in use, trying another one..."

**Cause:** A previous `npm run dev` process (from an earlier terminal/tab)
is still running.

**Solution:** Either use the new port Vite prints (e.g. `5174`), or find and
stop the old process with `Ctrl+C` in whichever terminal is still running
it, then restart on the usual port.

**Prevention:** Keep track of which terminal windows have a dev server
running, and stop old ones before starting new ones if you want to stay on
the default port.

---

### Symptom: Live mode shows demo-looking data even though "● Live" is toggled on

**Cause:** The toggle switching to "Live" only changes UI state — it
doesn't guarantee the underlying fetch succeeded. If the fetch fails
silently unnoticed (bad key, rate limit, network issue), the app falls back
to that pair's demo data.

**Solution:** Check the Status Banner directly below the header on the
Diagnose tab — it will show the actual fetch error text if one occurred,
rather than only trusting the toggle's visual state.

**Prevention:** After toggling Live mode, always glance at the status
banner to confirm a successful fetch (it shows "last updated ..." on
success) rather than assuming the toggle alone means it worked.

---

### Symptom: A price/pattern annotation seems to be missing from the candlestick chart

**Cause (historical, now fixed in the current version):** An SVG paint-order
bug — the pattern overlay was drawn in the code *before* the candles, so the
opaque candle bodies painted over and hid it. Worth knowing about if similar
custom SVG drawing is extended in the future: **elements drawn later in the
JSX appear visually on top** of elements drawn earlier, regardless of their
`x`/`y` position.

**Prevention for future SVG work:** Always draw background/reference layers
first (support/resistance lines, EMAs), then the main data (candles), then
any annotation that needs to be clearly visible on top (like the pattern
overlay) last.

---

### Symptom: A/every "Check pending entries" result comes back as Loss, especially for Neutral setups

**Cause (real bug, now fixed):** `resolveOutcome()` determined trade
direction from the saved `bias` label (`isLong = entry.bias === "Bullish"`).
But a **Neutral** diagnosis still carries a directional entry/stop/target
(built from the pair's underlying trend, not the final bias — these can
disagree when confidence is too low to earn a non-Neutral bias). Trusting
`bias` for direction meant a Neutral entry with a bullish-style trade
structure (stop below entry, target above) got checked as if it were a
short — and since price already sits *above* a below-entry stop, it read as
an instant loss even with completely flat price movement.

**Fix applied:** Direction is now derived from `entry.target > entry.entry`
instead of the `bias` field — always self-consistent, since stop/target are
built relative to entry regardless of what the final bias label says.

**Also fixed:** Neutral diagnoses can no longer be logged to the Journal at
all — the "Log this setup" button is disabled with an explanation, since a
Neutral read's suggested action is "stand aside" and has no real directional
trade behind it to track in the first place.

**Prevention for similar future bugs:** Any time two fields are meant to
describe the same thing (here: a label like `bias`, and the actual
entry/stop/target numbers), derive downstream logic from the authoritative
source (the numbers) rather than the label, or ensure both are always kept
in lockstep by construction.

---

### Symptom: Journal auto-check marks nearly everything (correctly-labeled Bullish/Bearish included) as an instant Loss

**Cause (real bug, now fixed):** Twelve Data's default behavior — when no
`timezone` parameter is sent — is to return candle timestamps in
**America/New_York exchange time**, not UTC. `checkOutcome.js` was parsing
those timestamps with no explicit timezone designator, which JavaScript
interprets as the **browser's own local timezone**. For anyone not in
UTC+0 (e.g. UTC+8), that's a timestamp misinterpretation of many hours —
enough to make `resolveOutcome()` compare a logged trade against stale
candles from *before* it was ever logged, rather than genuinely afterward.
Since normal price noise touches a tight stop level fairly often over any
random window, this produced near-guaranteed "loss" results regardless of
what the market actually did afterward.

**Fix applied:** `fetchCandles()` now explicitly requests
`&timezone=UTC` from Twelve Data, and `parseCandleTime()` explicitly
appends `Z` when parsing (rather than relying on ambiguous, browser-
dependent default parsing). Verified with a synthetic test simulating a
UTC+8 browser — confirmed both a stale pre-logging candle and a flat
post-logging candle now resolve correctly (`null`/pending) instead of a
spurious loss.

**If you already have journal entries logged before this fix:** any entry
that was auto-checked (via "Check pending entries") before this fix landed
may have an incorrect Win/Loss/Breakeven outcome baked in — the fix
prevents *future* mis-checks, it does not retroactively re-verify already-
closed entries. Delete and re-log anything you don't trust rather than
assuming old results are reliable.

**Prevention for similar future bugs:** Any time a date-time string crosses
a system boundary (an external API, in this case) without an explicit
timezone marker, treat that as a real risk, not a formatting detail — verify
which timezone the source actually uses (check the provider's docs directly
rather than assuming UTC) and make the parsing explicit rather than relying
on a JavaScript engine's default (which is itself environment-dependent,
making this exact bug invisible during local testing if the developer
happens to be in UTC+0).

---

### Symptom: `npm install` or `npm run dev` fails with unrelated network errors

**Cause:** No internet connection, or a restrictive network blocking access
to the npm registry (`registry.npmjs.org`) or, separately, Twelve Data's API
domain (`api.twelvedata.com`).

**Solution:** Verify general internet access first, then specifically try
visiting `https://registry.npmjs.org` and `https://api.twelvedata.com` in a
browser to isolate which one is blocked.

**Prevention:** If working in a restricted/corporate network, confirm both
domains are allow-listed before assuming the project itself is broken.
