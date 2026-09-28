/**
 * Candle time parsing — a generic utility, not outcome-specific.
 *
 * Originally lived inside src/analysis/checkOutcome.js. Moved here so
 * that src/lib/ — the project's dependency-free leaf layer (every other
 * module under src/lib/ has zero imports) — doesn't have to reach into
 * src/analysis/ just to parse a timestamp. checkOutcome.js's own use of
 * this function is unaffected; only its location changed.
 */

export function parseCandleTime(t) {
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
