// Fractal-style swing point detection: a candle is a swing high if its
// high is the max within a window of `leftBars`/`rightBars` neighbors
// on each side, and a swing low mirrors that on the low. This is the
// standard building block real chart-pattern recognition is built on
// — patterns are geometric relationships between these pivots, not
// something read off raw candle noise directly.

export function findSwingPoints(candles, leftBars = 3, rightBars = 3) {
  const raw = [];

  for (let i = leftBars; i < candles.length - rightBars; i++) {
    const window = candles.slice(i - leftBars, i + rightBars + 1);
    const isHigh = candles[i].high === Math.max(...window.map((c) => c.high));
    const isLow = candles[i].low === Math.min(...window.map((c) => c.low));

    if (isHigh) raw.push({ index: i, price: candles[i].high, time: candles[i].time, type: "high" });
    else if (isLow) raw.push({ index: i, price: candles[i].low, time: candles[i].time, type: "low" });
  }

  return simplifyAlternating(raw);
}

// Collapses consecutive same-type pivots (which happen in choppy data)
// down to the single most extreme one, so the result strictly
// alternates high/low/high/low — the shape every pattern check below
// assumes.
function simplifyAlternating(points) {
  const result = [];
  for (const p of points) {
    const prev = result[result.length - 1];
    if (prev && prev.type === p.type) {
      const morExtreme = p.type === "high" ? p.price > prev.price : p.price < prev.price;
      if (morExtreme) result[result.length - 1] = p;
    } else {
      result.push(p);
    }
  }
  return result;
}
