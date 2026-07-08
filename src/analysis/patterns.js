// Simple, transparent heuristics for swing structure, Fibonacci levels,
// and reversal candles. These are intentionally straightforward —
// good enough to drive the confluence checklist, not a substitute for
// a real backtested pattern-recognition engine.

// Finds the swing high and swing low over the last `lookback` candles
// (excluding the most recent `excludeRecent` candles, so the "current"
// candle can't be its own swing point).
export function findSwing(candles, lookback = 50, excludeRecent = 2) {
  const end = candles.length - excludeRecent;
  const start = Math.max(0, end - lookback);
  const window = candles.slice(start, end);

  let swingHigh = window[0];
  let swingLow = window[0];

  for (const c of window) {
    if (c.high > swingHigh.high) swingHigh = c;
    if (c.low < swingLow.low) swingLow = c;
  }

  // Direction: if the low happened after the high, price swung DOWN
  // most recently (retracement would be measured from high toward low,
  // i.e. an uptrend pulling back happens the other way around).
  const directionUp = swingLow.time < swingHigh.time; // low came first -> swing is upward into the high
  return { swingHigh, swingLow, directionUp };
}

// 61.8% retracement level of the most recent swing.
export function fib618(swingHigh, swingLow, directionUp) {
  const range = swingHigh.high - swingLow.low;
  return directionUp
    ? swingHigh.high - range * 0.618 // retracement down from the high
    : swingLow.low + range * 0.618; // retracement up from the low
}

// Is `price` within `tolerancePct` of `level`?
export function isNear(price, level, tolerancePct = 0.0015) {
  if (level === 0) return false;
  return Math.abs(price - level) / level <= tolerancePct;
}

// Very simple bullish/bearish engulfing detector on the last two candles —
// used as a rough stand-in for "supply/demand zone reaction".
export function recentEngulfing(candles, lookback = 3) {
  const recent = candles.slice(-lookback);
  for (let i = 1; i < recent.length; i++) {
    const prev = recent[i - 1];
    const curr = recent[i];
    const prevBearish = prev.close < prev.open;
    const prevBullish = prev.close > prev.open;
    const currBullish = curr.close > curr.open;
    const currBearish = curr.close < curr.open;

    if (prevBearish && currBullish && curr.close > prev.open && curr.open < prev.close) {
      return "bullish";
    }
    if (prevBullish && currBearish && curr.close < prev.open && curr.open > prev.close) {
      return "bearish";
    }
  }
  return null;
}

// Rough RSI divergence check: compares the direction of price vs RSI
// over the last `lookback` bars. Real divergence detection is more
// involved (matching actual swing pivots) — this is a simplified proxy.
export function detectRsiDivergence(closes, rsiValues, lookback = 10) {
  if (closes.length < lookback + 1 || rsiValues.length < lookback + 1) return null;

  const priceNow = closes[closes.length - 1];
  const priceThen = closes[closes.length - 1 - lookback];
  const rsiNow = rsiValues[rsiValues.length - 1];
  const rsiThen = rsiValues[rsiValues.length - 1 - lookback];

  if (priceNow < priceThen && rsiNow > rsiThen) return "bullish"; // lower low in price, higher low in RSI
  if (priceNow > priceThen && rsiNow < rsiThen) return "bearish"; // higher high in price, lower high in RSI
  return null;
}
