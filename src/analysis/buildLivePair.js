import { ema, rsi, macd, atr, last } from "./indicators.js";
import { findSwing, fib618, isNear, recentEngulfing, detectRsiDivergence } from "./patterns.js";
import { getNewsRisk } from "./newsRisk.js";
import { detectPattern } from "./chartPatterns.js";

const PIP_SIZE = { default: 0.0001, JPY: 0.01 };

function pipSizeFor(id) {
  return id.includes("JPY") ? PIP_SIZE.JPY : PIP_SIZE.default;
}

// Turns a raw candle array into the same object shape as the mock
// pairs in src/data/pairs.js — so every existing component (Vitals,
// ChartRead, ConfluencePanel, DiagnosisReport, PrescriptionPanel)
// works unchanged, whether the data is mock or live.
export function buildLivePair(id, name, candles) {
  const closes = candles.map((c) => c.close);
  const price = last(closes);
  const pip = pipSizeFor(id);

  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const rsiValues = rsi(closes, 14);
  const macdValues = macd(closes);
  const atrValues = atr(candles, 14);

  const lastEma20 = last(ema20);
  const lastEma50 = last(ema50);
  const lastRsi = last(rsiValues);
  const lastAtr = last(atrValues) ?? pip * 20;

  // --- Trend & momentum -------------------------------------------------
  let trend = "Neutral";
  if (lastEma20 > lastEma50 && price > lastEma50) trend = "Bullish";
  else if (lastEma20 < lastEma50 && price < lastEma50) trend = "Bearish";

  const rsiDistanceFromCenter = Math.abs(lastRsi - 50);
  let momentum = "Weak";
  if (rsiDistanceFromCenter >= 15) momentum = "Strong";
  else if (rsiDistanceFromCenter >= 5) momentum = "Moderate";

  // --- Swing structure & Fibonacci --------------------------------------
  const { swingHigh, swingLow, directionUp } = findSwing(candles, 50, 2);
  const fibLevel = fib618(swingHigh, swingLow, directionUp);
  const supportPrice = round(swingLow.low, id);
  const resistancePrice = round(swingHigh.high, id);

  // --- Confluence checks --------------------------------------------------
  const trendAlignmentActive = (trend === "Bullish" && lastEma20 > lastEma50) || (trend === "Bearish" && lastEma20 < lastEma50);
  const fibActive = isNear(price, fibLevel);
  const srActive = isNear(price, supportPrice) || isNear(price, resistancePrice);
  const emaActive = isNear(price, lastEma50, 0.002);

  const macdCross = detectMacdCross(macdValues);
  const macdActive = (trend === "Bullish" && macdCross === "bullish") || (trend === "Bearish" && macdCross === "bearish");

  const divergence = detectRsiDivergence(closes, rsiValues, 10);
  const rsiDivergenceActive = (trend === "Bullish" && divergence === "bullish") || (trend === "Bearish" && divergence === "bearish");

  const engulf = recentEngulfing(candles);
  const supplyDemandActive = (trend === "Bullish" && engulf === "bullish") || (trend === "Bearish" && engulf === "bearish");

  // Real geometric pattern recognition (double top/bottom, head &
  // shoulders, triangles) — see src/analysis/chartPatterns.js. Only
  // counts toward confidence when it's actually confirmed (broke its
  // neckline) and agrees with the current trend direction; a forming
  // or contradicting pattern is still surfaced for the chart view, it
  // just doesn't add points.
  const pattern = detectPattern(candles);
  const patternActive =
    !!pattern &&
    pattern.status === "confirmed" &&
    ((trend === "Bullish" && pattern.direction === "bullish") || (trend === "Bearish" && pattern.direction === "bearish"));

  // Spot forex has no reliable centralized volume, so that stays an
  // honest placeholder. News risk, however, is computed from a real
  // calendar of scheduled central bank decisions and NFP releases —
  // see src/analysis/newsRisk.js for coverage and limitations.
  const hasVolume = candles.some((c) => c.volume);
  const newsRisk = getNewsRisk(id);

  const confluences = [
    { key: "trend", label: "Trend alignment (EMA20/50 + price)", points: 20, active: trendAlignmentActive },
    { key: "fib", label: "Fibonacci 61.8% retracement", points: 15, active: fibActive },
    { key: "sd", label: "Reversal candle at swing zone", points: 20, active: supplyDemandActive },
    { key: "sr", label: "Prior support / resistance", points: 15, active: srActive },
    { key: "ema", label: "EMA50 proximity", points: 10, active: emaActive },
    { key: "rsi", label: "RSI divergence", points: 10, active: rsiDivergenceActive },
    { key: "macd", label: "MACD cross", points: 5, active: macdActive },
    { key: "pattern", label: pattern ? `Chart pattern: ${pattern.type}` : "Chart pattern", points: 15, active: patternActive },
    { key: "volume", label: hasVolume ? "Volume spike on reversal" : "Volume (unavailable for spot FX)", points: hasVolume ? 10 : 0, active: false },
  ];

  // --- Trade plan ---------------------------------------------------------
  const stopDistance = Math.max(lastAtr * 1.5, pip * 8);
  const entry = round(price, id);
  const stop = trend === "Bearish" ? round(price + stopDistance, id) : round(price - stopDistance, id);
  const target = trend === "Bearish" ? round(price - stopDistance * 2.5, id) : round(price + stopDistance * 2.5, id);

  const distanceToKeyLevelPips = Math.round(Math.min(Math.abs(price - supportPrice), Math.abs(price - resistancePrice)) / pip);

  return {
    id,
    name,
    price: round(price, id),
    trend,
    momentum,
    supportPrice,
    resistancePrice,
    fib618: round(fibLevel, id),
    newsRisk: newsRisk.level,
    newsRiskLabel: newsRisk.label,
    newsRiskNextEvent: newsRisk.nextEvent,
    distanceToKeyLevelPips,
    // ADR-011: already computed above for confluence active/inactive checks,
    // now also exposed on the returned pair so buildEvidenceSnapshot(pair)
    // (src/lib/evidenceSnapshot.js) has something to read via its allow-list.
    // No new calculation — these are the same values used just above,
    // simply promoted from local variables to return-object fields.
    ema20: lastEma20,
    ema50: lastEma50,
    macdCross,
    rsiDivergence: divergence,
    engulfDirection: engulf,
    closes: closes.slice(-30),
    // Keep everything fetchCandles actually returned (up to 200) rather
    // than discarding a third of it. This wasn't protecting anything —
    // candles aren't persisted to the Journal or read anywhere outside
    // the chart itself — and was part of why the chart's "full history"
    // was smaller than what was actually available.
    candles,
    entry,
    stop,
    target,
    confluences,
    chartPattern: pattern,
    lastUpdated: candles[candles.length - 1].time,
  };
}

function detectMacdCross(macdValues) {
  if (macdValues.length < 2) return null;
  const prevHist = macdValues[macdValues.length - 2].histogram;
  const currHist = macdValues[macdValues.length - 1].histogram;
  if (prevHist == null || currHist == null) return null;
  if (prevHist < 0 && currHist > 0) return "bullish";
  if (prevHist > 0 && currHist < 0) return "bearish";
  return null;
}

function round(value, id) {
  const decimals = id.includes("JPY") ? 3 : 5;
  return Number(value.toFixed(decimals));
}
