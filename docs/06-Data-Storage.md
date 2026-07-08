# 06 — Data Storage (in place of a Database)

## Purpose of this document
Documents how and where PipDoctor actually stores data, since there is no
traditional database. Structured to answer the same questions a database
document normally would.

---

## What data exists, and where it lives

| Data | Where it lives | Persisted? |
|---|---|---|
| Journal entries (logged diagnoses + outcomes) | Browser `localStorage`, key `pipdoctor_journal_v1` | Yes — survives closing the tab/browser, but is specific to one browser on one machine |
| Live market data (candles, computed pair object) | In-memory only (React state), with a 60-second cache | No — refetched on reload |
| Demo/mock pair data | Hardcoded in `src/data/pairs.js`, regenerated fresh (deterministically) on every load | No — but it's code, not user data, so this is expected |
| Selected pair, active tab, Live/Demo toggle | In-memory only (React state) | No — resets to defaults on reload |
| Macro event calendar | Hardcoded in `src/data/macroEvents.js` | N/A — static reference data shipped with the code |

## Journal data — the closest thing to a real "table"

Stored as a single JSON array under one `localStorage` key. Each entry has
this shape:

```js
{
  id: "1751812345678-a1b2c3",       // generated at creation time
  loggedAt: "2026-07-06T14:32:10.000Z",
  pairId: "EURUSD",
  pairName: "EUR/USD",
  bias: "Bearish",
  confidence: 75,
  stars: 4,
  action: "Look for selling opportunities on rallies.",
  riskLevel: "Low",
  activeConfluenceLabels: ["Trend alignment (EMA20/50 + price)", "..."],
  entry: 1.1433,
  stop: 1.14442,
  target: 1.14051,
  dataMode: "live",                  // "live" | "demo"
  outcome: "pending",                // "pending" | "win" | "loss" | "breakeven"
  closedAt: null,                    // set when outcome changes from pending
  closePrice: null                   // set by auto-check when a level is hit
}
```

This is managed entirely by `src/hooks/useJournal.js`, which exposes
`addEntry`, `updateEntry`, and `deleteEntry` functions that read the whole
array, modify it, and write the whole array back with
`localStorage.setItem`.

## Why `localStorage` instead of a real database

- Total data volume is tiny (a personal trade journal, realistically dozens
  to a few hundred entries)
- No need for multi-device access, backups, or complex queries (filtering
  and sorting the array in JavaScript is more than fast enough at this
  scale)
- Zero setup cost — works the moment the app loads, no server or database
  installation required

## Limitations of this approach (stated plainly)

- **Data is tied to one browser on one machine.** Clearing browser data,
  using a different browser, or using a different computer means the
  journal is gone or inaccessible.
- **No backup.** If `localStorage` is cleared, the journal is unrecoverable
  unless the user manually exports it (not currently a built-in feature).
- **~5–10MB storage ceiling** (varies by browser) — not a real concern at
  this data volume, but worth knowing.
- **Not encrypted.** Anyone with access to the browser profile can read the
  raw journal data via developer tools. This is a low-stakes concern given
  the data (trade setups, not financial account credentials), but is noted
  here for completeness. See [14-Security.md](./14-Security.md).

## ER-diagram equivalent

There's only one real "entity," so a full ER diagram isn't meaningful here.
For completeness:

```mermaid
erDiagram
    JOURNAL_ENTRY {
        string id PK
        string loggedAt
        string pairId
        string pairName
        string bias
        int confidence
        int stars
        string action
        string riskLevel
        string_array activeConfluenceLabels
        float entry
        float stop
        float target
        string dataMode
        string outcome
        string closedAt
        float closePrice
    }
```

## Migrations / schema management

Not applicable — there is no schema enforcement. If the shape of a journal
entry changes in future code, older entries already in a user's
`localStorage` simply keep their old shape (JavaScript objects don't require
matching fields), which is a known trade-off of this simple approach. A
schema version field could be added later if this becomes a problem — see
[18-Future-Roadmap.md](./18-Future-Roadmap.md).

## Backup strategy

None currently exists. TBC — a simple "export journal as JSON" button would
be a low-effort addition if backups become important.
