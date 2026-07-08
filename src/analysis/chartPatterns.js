import { findSwingPoints } from "./swingPoints.js";
import { isNear } from "./patterns.js";

// Finds the most recent window of `size` consecutive swing points
// (within `maxLookback` of the end) whose last point matches `endType`.
// Since swings strictly alternate high/low, this is enough to recover
// well-formed triples/quintuples without extra type-matching logic.
function mostRecentWindow(swings, size, endType, maxLookback) {
  const start = Math.max(0, swings.length - maxLookback);
  for (let end = swings.length; end - size >= start; end--) {
    const window = swings.slice(end - size, end);
    if (window[window.length - 1].type === endType) return window;
  }
  return null;
}

function detectDoubleTop(swings, lastClose) {
  const triple = mostRecentWindow(swings, 3, "high", 8);
  if (!triple) return null;
  const [a, trough, b] = triple;
  if (!isNear(a.price, b.price, 0.0025)) return null;

  return {
    type: "Double Top",
    direction: "bearish",
    points: [a, trough, b],
    neckline: trough.price,
    status: lastClose < trough.price ? "confirmed" : "forming",
    description: `Two peaks near ${b.price} with a neckline at ${trough.price.toFixed(5)}.`,
  };
}

function detectDoubleBottom(swings, lastClose) {
  const triple = mostRecentWindow(swings, 3, "low", 8);
  if (!triple) return null;
  const [a, peak, b] = triple;
  if (!isNear(a.price, b.price, 0.0025)) return null;

  return {
    type: "Double Bottom",
    direction: "bullish",
    points: [a, peak, b],
    neckline: peak.price,
    status: lastClose > peak.price ? "confirmed" : "forming",
    description: `Two troughs near ${b.price} with a neckline at ${peak.price.toFixed(5)}.`,
  };
}

function detectHeadAndShoulders(swings, lastClose) {
  const q = mostRecentWindow(swings, 5, "high", 10);
  if (!q) return null;
  const [s1, t1, head, t2, s2] = q;
  if (!(head.price > s1.price && head.price > s2.price)) return null;
  if (!isNear(s1.price, s2.price, 0.006)) return null;
  if (!isNear(t1.price, t2.price, 0.006)) return null;

  const neckline = (t1.price + t2.price) / 2;
  return {
    type: "Head & Shoulders",
    direction: "bearish",
    points: [s1, t1, head, t2, s2],
    neckline,
    status: lastClose < neckline ? "confirmed" : "forming",
    description: `Head at ${head.price} above two similar shoulders, neckline near ${neckline.toFixed(5)}.`,
  };
}

function detectInverseHeadAndShoulders(swings, lastClose) {
  const q = mostRecentWindow(swings, 5, "low", 10);
  if (!q) return null;
  const [s1, t1, head, t2, s2] = q;
  if (!(head.price < s1.price && head.price < s2.price)) return null;
  if (!isNear(s1.price, s2.price, 0.006)) return null;
  if (!isNear(t1.price, t2.price, 0.006)) return null;

  const neckline = (t1.price + t2.price) / 2;
  return {
    type: "Inverse Head & Shoulders",
    direction: "bullish",
    points: [s1, t1, head, t2, s2],
    neckline,
    status: lastClose > neckline ? "confirmed" : "forming",
    description: `Head at ${head.price} below two similar shoulders, neckline near ${neckline.toFixed(5)}.`,
  };
}

function detectTriangle(swings, lastClose) {
  const recent = swings.slice(-10);
  const highs = recent.filter((s) => s.type === "high").slice(-3);
  const lows = recent.filter((s) => s.type === "low").slice(-3);
  if (highs.length < 2 || lows.length < 2) return null;

  const highSlope = (highs[highs.length - 1].price - highs[0].price) / (highs[highs.length - 1].index - highs[0].index || 1);
  const lowSlope = (lows[lows.length - 1].price - lows[0].price) / (lows[lows.length - 1].index - lows[0].index || 1);

  const avgPrice = (highs[highs.length - 1].price + lows[lows.length - 1].price) / 2;
  const flatThreshold = avgPrice * 0.00006; // slope magnitude below this counts as "flat"

  const highsFlat = Math.abs(highSlope) < flatThreshold;
  const lowsFlat = Math.abs(lowSlope) < flatThreshold;
  const highsFalling = highSlope < -flatThreshold;
  const lowsRising = lowSlope > flatThreshold;

  const resistance = highs[highs.length - 1].price;
  const support = lows[lows.length - 1].price;
  const points = [...highs, ...lows].sort((a, b) => a.index - b.index);

  if (highsFlat && lowsRising) {
    return {
      type: "Ascending Triangle",
      direction: "bullish",
      points,
      neckline: resistance,
      status: lastClose > resistance ? "confirmed" : "forming",
      description: `Flat resistance near ${resistance.toFixed(5)} with rising support.`,
    };
  }
  if (lowsFlat && highsFalling) {
    return {
      type: "Descending Triangle",
      direction: "bearish",
      points,
      neckline: support,
      status: lastClose < support ? "confirmed" : "forming",
      description: `Flat support near ${support.toFixed(5)} with falling resistance.`,
    };
  }
  if (highsFalling && lowsRising) {
    return {
      type: "Symmetrical Triangle",
      direction: null, // genuinely ambiguous — could break either way
      points,
      neckline: null,
      status: "forming",
      description: `Converging highs and lows — no clear breakout direction yet.`,
    };
  }
  return null;
}

// Runs every detector and returns the single most recently formed
// pattern (by the index of its last defining point), or null if
// nothing was found. Real pattern recognition, not a hand-set flag —
// but still a heuristic: real technical analysts would also weigh
// volume-at-breakout and broader context this doesn't have access to.
export function detectPattern(candles, leftBars = 3, rightBars = 3) {
  if (candles.length < 30) return null;
  const swings = findSwingPoints(candles, leftBars, rightBars);
  const lastClose = candles[candles.length - 1].close;

  const candidates = [
    detectDoubleTop(swings, lastClose),
    detectDoubleBottom(swings, lastClose),
    detectHeadAndShoulders(swings, lastClose),
    detectInverseHeadAndShoulders(swings, lastClose),
    detectTriangle(swings, lastClose),
  ].filter(Boolean);

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.points[b.points.length - 1].index - a.points[a.points.length - 1].index);
  return candidates[0];
}
