/**
 * Evidence Snapshot — ADR-011
 *
 * An Evidence Snapshot is the immutable record of everything PipDoctor's
 * diagnostic process actually observed and computed at the moment a specific
 * Diagnosis was produced — including what did and did not contribute to that
 * Diagnosis's confidence — captured independently of which producer
 * requested the Diagnosis.
 *
 * This module has no knowledge of React, Journal, localStorage, UI, Case
 * History, or Backtester persistence — mirroring src/lib/opportunitySignature.js.
 * Any future producer (Backtester included) can call buildEvidenceSnapshot(pair)
 * unmodified; see the Backtester compatibility check recorded in
 * SESSION_HISTORY.md for this package.
 *
 * ALLOW-LIST, NOT A COPY: every field below is named explicitly, on both the
 * read side (from `pair`) and the write side (into the snapshot). This
 * function must never spread, clone, or otherwise implicitly forward `pair`
 * or any of its sub-objects wholesale — see ADR-011's "Alternatives
 * Considered" for why. Adding a field here is a deliberate architectural
 * decision, not a side effect of something else changing shape.
 *
 * NOT EVIDENCE, BY DESIGN — never read here regardless of what `pair` or the
 * caller may also have in scope: bias/confidence/stars/action/riskLevel
 * (Diagnosis's conclusions, not its inputs), Prescription's fields, Trader
 * Decision, Lessons, Outcome fields, or any timestamp (the producer owns its
 * own).
 *
 * NULL SEMANTICS (see ADR-011 "Schema Evolution"): a `null` value in `basis`
 * means the producer/version did not provide that field. It never means the
 * underlying condition was evaluated and found absent. Demo-mode pairs
 * (src/data/pairs.js) do not compute EMA/MACD/RSI-divergence/engulfing
 * values at all, so every Demo-sourced snapshot will legitimately have
 * these `basis` fields as `null` — this is expected, not a bug, and must
 * not be read as "condition checked, not present." `patternDetected` is an
 * exception: Demo mode runs genuine detectPattern() against its own
 * generated candle history (see pairs.js's own comment), so it is
 * populated for Demo-sourced snapshots too — confirmed by real browser
 * verification, not assumed. The null-vs-populated boundary runs
 * per-field, not per-producer.
 *
 * `basis.indicatorsComputed` (see ADR-011, added Session #22): resolves a
 * real ambiguity found after the fields above were first implemented.
 * `macdCross`/`rsiDivergence`/`engulfDirection` each return `null` from
 * their detector functions for two genuinely different reasons — "not
 * enough data to evaluate" and "evaluated, no qualifying signal found" —
 * which were indistinguishable at this boundary. Traced directly: this is
 * a single, producer-level fact, not three independent ones — all three
 * fields are set together, unconditionally, in buildLivePair.js's one
 * return statement (Live/Backtest), or never set at all in pairs.js
 * (Demo) — never a mixed state. `indicatorsComputed` records that one
 * shared fact, preserving something PipDoctor's own code already knows
 * structurally; it introduces no new market calculation.
 *
 *   indicatorsComputed: true,  macdCross: "bullish"/"bearish"  -> evaluated, signal found
 *   indicatorsComputed: true,  macdCross: null                 -> evaluated, no qualifying signal
 *   indicatorsComputed: false, macdCross: null                 -> not evaluated by this producer
 *
 * Same interpretation for rsiDivergence and engulfDirection.
 */

function deepFreeze(value) {
  if (value === null || typeof value !== "object") return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

export function buildEvidenceSnapshot(pair) {
  const snapshot = {
    confluences: pair.confluences.map((c) => ({
      key: c.key,
      label: c.label,
      points: c.points,
      active: c.active,
    })),

    basis: {
      // ADR-011 (Session #22): a single, explicit producer-level signal,
      // not inferred from ema20 or any other field used as a proxy. All
      // three indicator fields below are set together, unconditionally, in
      // buildLivePair.js's one return statement, or never set at all in
      // pairs.js — confirmed by direct inspection, never a mixed state.
      indicatorsComputed:
        Object.prototype.hasOwnProperty.call(pair, "macdCross") &&
        Object.prototype.hasOwnProperty.call(pair, "rsiDivergence") &&
        Object.prototype.hasOwnProperty.call(pair, "engulfDirection"),
      ema20: pair.ema20 ?? null,
      ema50: pair.ema50 ?? null,
      fib618: pair.fib618 ?? null,
      supportPrice: pair.supportPrice ?? null,
      resistancePrice: pair.resistancePrice ?? null,
      macdCross: pair.macdCross ?? null,
      rsiDivergence: pair.rsiDivergence ?? null,
      engulfDirection: pair.engulfDirection ?? null,
    },

    risk: {
      newsRisk: pair.newsRisk ?? null,
      distanceToKeyLevelPips: pair.distanceToKeyLevelPips ?? null,
    },

    patternDetected: pair.chartPattern
      ? {
          type: pair.chartPattern.type,
          direction: pair.chartPattern.direction,
          status: pair.chartPattern.status,
          neckline: pair.chartPattern.neckline,
        }
      : null,
  };

  return deepFreeze(snapshot);
}
