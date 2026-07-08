// Walks forward through real historical candles, running the *exact
// same* diagnostic logic used live at each point (using only candles
// that would have existed up to that moment — no lookahead), then
// checks whether price hit the target or the stop first. This is a
// simplified backtest: no spread/slippage/commission, one trade open
// at a time, execution assumed at the signal candle's close.

import { buildLivePair } from "./buildLivePair.js";
import { diagnose } from "../engine/diagnosticEngine.js";

const MIN_LOOKBACK = 60; // enough candles for EMA50 / MACD(26,9) / ATR14 to be meaningful

export function runBacktest(candles, id, name, options = {}) {
  const { confidenceThreshold = 50, maxHoldBars = 80 } = options;
  const trades = [];

  let i = MIN_LOOKBACK;
  while (i < candles.length - 1) {
    const slice = candles.slice(0, i + 1);

    let pair, diag;
    try {
      pair = buildLivePair(id, name, slice);
      diag = diagnose(pair);
    } catch {
      i++;
      continue;
    }

    if (diag.bias !== "Neutral" && diag.confidence >= confidenceThreshold) {
      const isLong = diag.bias === "Bullish";
      const forwardEnd = Math.min(candles.length, i + 1 + maxHoldBars);
      let outcome = "timeout";
      let exitIndex = forwardEnd - 1;

      for (let j = i + 1; j < forwardEnd; j++) {
        const c = candles[j];
        if (isLong) {
          if (c.low <= pair.stop) {
            outcome = "loss";
            exitIndex = j;
            break;
          }
          if (c.high >= pair.target) {
            outcome = "win";
            exitIndex = j;
            break;
          }
        } else {
          if (c.high >= pair.stop) {
            outcome = "loss";
            exitIndex = j;
            break;
          }
          if (c.low <= pair.target) {
            outcome = "win";
            exitIndex = j;
            break;
          }
        }
      }

      trades.push({
        time: candles[i].time,
        bias: diag.bias,
        confidence: diag.confidence,
        entry: pair.entry,
        stop: pair.stop,
        target: pair.target,
        outcome,
        barsHeld: exitIndex - i,
      });

      i = exitIndex + 1; // don't open a new trade until this one resolves
    } else {
      i++;
    }
  }

  return { trades, summary: summarize(trades) };
}

function summarize(trades) {
  const decisive = trades.filter((t) => t.outcome === "win" || t.outcome === "loss");
  const wins = decisive.filter((t) => t.outcome === "win").length;
  const losses = decisive.filter((t) => t.outcome === "loss").length;
  const timeouts = trades.length - decisive.length;
  const winRate = decisive.length ? Math.round((wins / decisive.length) * 100) : null;

  const buckets = [
    { label: "50–64%", min: 50, max: 65 },
    { label: "65–79%", min: 65, max: 80 },
    { label: "80–100%", min: 80, max: 101 },
  ].map((b) => {
    const inBucket = decisive.filter((t) => t.confidence >= b.min && t.confidence < b.max);
    const bucketWins = inBucket.filter((t) => t.outcome === "win").length;
    return {
      label: b.label,
      count: inBucket.length,
      winRate: inBucket.length ? Math.round((bucketWins / inBucket.length) * 100) : null,
    };
  });

  return { totalSignals: trades.length, decisive: decisive.length, wins, losses, timeouts, winRate, buckets };
}
