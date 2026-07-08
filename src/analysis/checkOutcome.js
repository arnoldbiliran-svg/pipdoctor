// Given a journal entry and a fresh batch of candles, checks whether
// price has hit the target or the stop at any point since the entry
// was logged. Returns null if still unresolved (neither level touched
// yet), or { outcome, closePrice, closedAt } if resolved.

function parseCandleTime(t) {
  // Twelve Data returns "YYYY-MM-DD HH:MM:SS" — now always in UTC, since
  // fetchCandles() explicitly requests timezone=UTC. The "Z" suffix here
  // is not optional: without it, JavaScript parses a date-time string
  // with no timezone designator as *local browser time*, which silently
  // corrupted every comparison for anyone not in UTC+0 (e.g. a candle
  // meant to be 14:00 UTC was being read as 14:00 in the browser's own
  // timezone — off by several hours, sometimes landing on the wrong side
  // of "before vs after this trade was logged" entirely).
  return new Date(t.replace(" ", "T") + "Z").getTime();
}

export function resolveOutcome(entry, candles) {
  // Derive direction from the actual entry/target relationship rather than
  // trusting the saved `bias` label. These normally agree, but a Neutral
  // diagnosis still carries a directional entry/stop/target (built from
  // the pair's underlying trend, not the final bias) — trusting bias there
  // silently checked the wrong direction and could mark a flat, unmoved
  // price as an instant loss. Comparing target vs entry price is always
  // self-consistent, since stop/target are built relative to entry.
  const isLong = entry.target > entry.entry;
  const loggedTime = new Date(entry.loggedAt).getTime();

  const relevant = candles
    .map((c) => ({ ...c, ts: parseCandleTime(c.time) }))
    .filter((c) => c.ts >= loggedTime)
    .sort((a, b) => a.ts - b.ts);

  for (const c of relevant) {
    if (isLong) {
      if (c.low <= entry.stop) return { outcome: "loss", closePrice: entry.stop, closedAt: new Date(c.ts).toISOString() };
      if (c.high >= entry.target) return { outcome: "win", closePrice: entry.target, closedAt: new Date(c.ts).toISOString() };
    } else {
      if (c.high >= entry.stop) return { outcome: "loss", closePrice: entry.stop, closedAt: new Date(c.ts).toISOString() };
      if (c.low <= entry.target) return { outcome: "win", closePrice: entry.target, closedAt: new Date(c.ts).toISOString() };
    }
  }
  return null;
}
