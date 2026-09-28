/**
 * Chart Snapshot — ADR-012
 *
 * A Chart Snapshot is the immutable historical record of what a Journal
 * Entry's chart looked like at diagnosis time — the raw candles PipDoctor
 * had on screen, and the exact pattern geometry it identified — captured
 * independently of whatever today's chart or detector would produce if
 * asked again later.
 *
 * This module has no knowledge of React, Journal persistence, localStorage,
 * or UI — mirroring src/lib/evidenceSnapshot.js and src/lib/opportunitySignature.js.
 *
 * RAW + DIAGNOSIS-TIME GEOMETRY, NOT DERIVED PRESENTATION DATA: this module
 * persists preCandles (raw inputs) and patternPoints (the geometry actually
 * identified), never EMA values or other deterministic chart overlays —
 * those are cheaply recomputed from preCandles by CandlestickChart.jsx
 * itself, exactly as it already does for live pairs. See ADR-012.
 *
 * WHY patternPoints IS PERSISTED SEPARATELY FROM preCandles, EVEN THOUGH A
 * 100-CANDLE REPLAY REPRODUCED TODAY'S DETECTOR EXACTLY IN EMPIRICAL
 * TESTING: replay-equivalence only holds for the detector version that
 * produced it. If chartPatterns.js's algorithm changes later, rerunning it
 * against these same preCandles could produce a different result than what
 * PipDoctor actually saw at logging time. Persisting patternPoints directly
 * — the exact { index, price, time, type } geometry buildLivePair's
 * detectPattern() already computed — preserves that historical fact
 * independent of future detector behavior, at near-zero cost (the points
 * already exist on pair.chartPattern; nothing new is calculated here).
 *
 * NULL SEMANTICS: patternPoints is `{...}[] | null`, matching
 * evidenceSnapshot's own patternDetected — null means no pattern fired at
 * logging time, not "not captured."  postCandles is `{...}[] | null` —
 * null means the outcome has not yet been resolved (or was resolved
 * manually, with no fresh candle fetch available to attach). Both are
 * genuinely absent states, not zero-length arrays, so a consumer can
 * distinguish "we checked and there was nothing" from "nothing to show."
 */

import { parseCandleTime } from "./candleTime.js";

const PRE_CANDLES = 100;

function deepFreeze(value) {
  if (value === null || typeof value !== "object") return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

function copyCandle(c) {
  return { time: c.time, open: c.open, high: c.high, low: c.low, close: c.close };
}

/**
 * Pure builder, called once at logging time (App.jsx's handleLog), from
 * the same `pair` buildEvidenceSnapshot(pair) also reads — a parallel
 * product of the same input state, not derived from the Diagnosis or the
 * Evidence Snapshot.
 */
export function buildChartSnapshot(pair) {
  const candles = pair.candles || [];

  const snapshot = {
    // pairMeta's `symbol` and `name` are the same string today (e.g.
    // "EUR/USD") — see src/data/pairs.js. Read from `pair.name` since
    // that's what's already in scope at every call site; not a new
    // lookup.
    symbol: pair.name,
    // The app fetches and displays exactly one timeframe today ("1h" —
    // see useLiveMarketData.js, BacktestPanel.jsx). Recorded explicitly
    // rather than assumed by every future reader, so a future multi-
    // timeframe change is additive instead of a silent breaking change
    // for old snapshots.
    timeframe: "1h",
    preCandles: candles.slice(-PRE_CANDLES).map(copyCandle),
    patternPoints: pair.chartPattern
      ? pair.chartPattern.points.map((p) => ({ index: p.index, price: p.price, time: p.time, type: p.type }))
      : null,
    postCandles: null,
  };

  return deepFreeze(snapshot);
}

/**
 * The only sanctioned way to add postCandles to an existing Chart
 * Snapshot. Returns a new, independently frozen snapshot; never mutates
 * the one passed in. preCandles and patternPoints are carried over
 * unchanged — this function has no parameter through which they could be
 * replaced, by construction, the same discipline ADR-011 applied to
 * recordOutcome itself.
 */
export function withPostCandles(chartSnapshot, postCandles) {
  return deepFreeze({
    symbol: chartSnapshot.symbol,
    timeframe: chartSnapshot.timeframe,
    preCandles: chartSnapshot.preCandles,
    patternPoints: chartSnapshot.patternPoints,
    postCandles: postCandles ?? null,
  });
}

/**
 * Given a freshly fetched candle batch (the same one resolveOutcome() in
 * checkOutcome.js already receives) and the entry's own loggedAt, returns
 * the candles that occurred at-or-after logging time.
 *
 * The >= (not >) is deliberate, not an oversight: it exactly mirrors
 * resolveOutcome's own `c.ts >= loggedTime` filter. At hourly-candle
 * granularity, the candle that was still forming at the moment of
 * logging (chartSnapshot's last preCandle) is also the candle inside
 * which the outcome-triggering touch may have happened — resolveOutcome
 * already considers that candle's later-observed high/low when deciding
 * win/loss. If selectPostCandles used `>` instead, an entry could
 * resolve as a win/loss because of a wick in that boundary candle while
 * the chart evidence for it silently vanished. So postCandles and the
 * outcome decision must use the same boundary, or they'd disagree with
 * each other.
 *
 * This means the same clock-hour CAN legitimately appear once in
 * preCandles (as it looked, still forming, at logging time) and again in
 * postCandles (as it looked once resolved/re-fetched later) — these are
 * two different observations of the same hour, not a duplicated fact.
 * buildHistoricalPair() below is responsible for reconciling that when
 * assembling a single candle array for display.
 */
export function selectPostCandles(candles, loggedAt) {
  const loggedTime = new Date(loggedAt).getTime();
  return candles
    .filter((c) => parseCandleTime(c.time) >= loggedTime)
    .sort((a, b) => parseCandleTime(a.time) - parseCandleTime(b.time))
    .map(copyCandle);
}

/**
 * Adapts a Journal Entry (evidenceSnapshot + chartSnapshot) into the
 * pair-shaped object CandlestickChart.jsx already knows how to render —
 * so no second chart renderer is needed. Pure presentation assembly, not
 * a new domain concept: every field here already exists somewhere on the
 * entry; this only reshapes it into the shape one existing component
 * expects.
 *
 * Returns null if the entry has no chartSnapshot — callers must not
 * fabricate historical chart data for entries logged before ADR-012.
 */
export function buildHistoricalPair(entry) {
  const snapshot = entry.chartSnapshot;
  if (!snapshot) return null;

  const pre = snapshot.preCandles ?? [];
  const post = snapshot.postCandles ?? [];
  // Reconcile, don't just concatenate: pre and post can legitimately
  // share one boundary hour (see selectPostCandles' docstring above). On
  // that collision, keep the postCandles observation, not the preCandles
  // one — post is the later, more complete data for that hour and may be
  // the very candle whose wick triggered the outcome; silently keeping
  // the earlier, mid-formation snapshot instead would hide that evidence
  // on the chart. The stored preCandles/postCandles arrays themselves are
  // never altered by this — only this display-time assembly.
  const postTimes = new Set(post.map((c) => c.time));
  const candles = [...pre.filter((c) => !postTimes.has(c.time)), ...post];

  const basis = entry.evidenceSnapshot?.basis ?? {};
  const patternDetected = entry.evidenceSnapshot?.patternDetected ?? null;

  return {
    name: snapshot.symbol,
    candles,
    supportPrice: basis.supportPrice ?? null,
    resistancePrice: basis.resistancePrice ?? null,
    fib618: basis.fib618 ?? null,
    entry: entry.entry,
    stop: entry.stop,
    target: entry.target,
    // Points only exist in chartSnapshot (ADR-012); type/direction/
    // status/neckline only exist in evidenceSnapshot.patternDetected
    // (ADR-011). Both must be present to render a faithful overlay —
    // an entry from a version that had one but not the other shows no
    // pattern rather than a partial/misleading one.
    chartPattern:
      patternDetected && snapshot.patternPoints
        ? { ...patternDetected, points: snapshot.patternPoints }
        : null,
  };
}
