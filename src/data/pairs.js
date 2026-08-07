import { getNewsRisk } from "../analysis/newsRisk.js";
import { detectPattern } from "../analysis/chartPatterns.js";

// Simulated market data. Swap this module out for a real broker/TradingView
// feed later — every component only depends on this shape, not the source.

function buildCloses(seedPoints) {
  // Small helper so each pair's "chart" is a simple, readable price path.
  return seedPoints;
}

// Deterministic pseudo-random generator (seeded by pair id) so the demo
// candlestick chart looks the same on every reload instead of flickering.
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function next() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) || 1;
}

// Generates a plausible-looking OHLC candle history ending at `endPrice`,
// purely for visualizing the demo candlestick chart — not used for any
// confluence calculation in demo mode (those stay hand-set in each pair
// object below).
//
// bars defaults to 300, not a small "just enough to look like a chart"
// number: at 300 candles, the fixed-width chart (see CandlestickChart.jsx
// / chartDisplayPolicy.js) genuinely exceeds any normal viewport width,
// so scrolling reveals real additional history rather than the entire
// dataset already being visible at once. 80 was the original value and
// is exactly why "scroll to see the full history" wasn't actually true —
// the full history already fit on screen.
function generateMockCandles(id, endPrice, bars = 300) {
  const pip = id.includes("JPY") ? 0.01 : 0.0001;
  const rand = seededRandom(hashString(id));
  const candles = [];
  let price = endPrice - (rand() - 0.5) * pip * 500;

  for (let i = 0; i < bars; i++) {
    const open = price;
    const drift = (rand() - 0.49) * pip * 25;
    const close = open + drift;
    const high = Math.max(open, close) + rand() * pip * 12;
    const low = Math.min(open, close) - rand() * pip * 12;
    const decimals = id.includes("JPY") ? 3 : 5;
    candles.push({
      time: new Date(Date.now() - (bars - i) * 3600_000).toISOString(),
      open: Number(open.toFixed(decimals)),
      high: Number(high.toFixed(decimals)),
      low: Number(low.toFixed(decimals)),
      close: Number(close.toFixed(decimals)),
    });
    price = close;
  }

  candles[candles.length - 1].close = endPrice; // land exactly on the pair's declared price
  return candles;
}

// Domain model, as of this fix (see MANIFEST/CHANGELOG for the audit
// that produced it):
//
// pairMeta is the Pair Catalog — every trading instrument PipDoctor
// supports, in both Demo and Live mode. Selectable in the UI always
// means "a valid instrument," not "has bundled demo data."
//
// demoPairs is the Demo Diagnostic Dataset — a deliberately partial set
// of bundled, hand-authored demo profiles. It is NOT required to cover
// every entry in pairMeta, and it never will be by default: adding a
// pair to the catalog does not obligate anyone to author demo data for
// it. A pair catalog entry with no demo profile is a normal, valid
// state, not a gap to silently patch around.
//
// Live mode is fully independent of demoPairs — it builds its own pair
// shape from real market data (see buildLivePair.js) for any pair in
// pairMeta, regardless of whether that pair has a demo profile. It does
// not fall back to demo data while loading or on error; see App.jsx and
// StatusBanner.jsx for the loading/error states that replaced that
// fallback.
//
// Anything that needs to know whether a specific pair has a demo
// profile should call findDemoPair(pairId) below and explicitly handle
// a null result — not assume one exists.

export const pairMeta = [
  { id: "EURUSD", name: "EUR/USD", symbol: "EUR/USD" },
  { id: "GBPUSD", name: "GBP/USD", symbol: "GBP/USD" },
  { id: "USDJPY", name: "USD/JPY", symbol: "USD/JPY" },
  { id: "AUDUSD", name: "AUD/USD", symbol: "AUD/USD" },
  { id: "USDCHF", name: "USD/CHF", symbol: "USD/CHF" },
  { id: "NZDUSD", name: "NZD/USD", symbol: "NZD/USD" },
  { id: "USDCAD", name: "USD/CAD", symbol: "USD/CAD" },
  { id: "EURGBP", name: "EUR/GBP", symbol: "EUR/GBP" },
  { id: "EURJPY", name: "EUR/JPY", symbol: "EUR/JPY" },
  { id: "GBPJPY", name: "GBP/JPY", symbol: "GBP/JPY" },
  { id: "EURAUD", name: "EUR/AUD", symbol: "EUR/AUD" },
  { id: "EURCHF", name: "EUR/CHF", symbol: "EUR/CHF" },
  { id: "AUDJPY", name: "AUD/JPY", symbol: "AUD/JPY" },
  { id: "CADJPY", name: "CAD/JPY", symbol: "CAD/JPY" },
  { id: "CHFJPY", name: "CHF/JPY", symbol: "CHF/JPY" },
  { id: "NZDJPY", name: "NZD/JPY", symbol: "NZD/JPY" },
];

export const demoPairs = [
  {
    id: "EURUSD",
    name: "EUR/USD",
    price: 1.0845,
    trend: "Bullish",
    momentum: "Moderate",
    supportPrice: 1.0790,
    resistancePrice: 1.0910,
    fib618: 1.0838,
    newsRisk: "Low",
    distanceToKeyLevelPips: 55,
    closes: buildCloses([1.0790, 1.0805, 1.0830, 1.0880, 1.0900, 1.0870, 1.0838, 1.0845, 1.0852, 1.0861]),
    entry: 1.0845,
    stop: 1.0820,
    target: 1.0895,
    confluences: [
      { key: "trend", label: "Trend alignment (HTF + LTF agree)", points: 20, active: true },
      { key: "fib", label: "Fibonacci 61.8% retracement", points: 15, active: true },
      { key: "sd", label: "Supply/demand zone reaction", points: 20, active: true },
      { key: "sr", label: "Prior support / resistance", points: 15, active: true },
      { key: "ema", label: "200 EMA bounce", points: 10, active: true },
      { key: "rsi", label: "RSI divergence", points: 10, active: true },
      { key: "macd", label: "MACD cross", points: 5, active: false },
      { key: "volume", label: "Volume spike on reversal", points: 10, active: false },
    ],
  },
  {
    id: "GBPUSD",
    name: "GBP/USD",
    price: 1.2634,
    trend: "Bearish",
    momentum: "Strong",
    supportPrice: 1.2560,
    resistancePrice: 1.2700,
    fib618: 1.2648,
    newsRisk: "High",
    distanceToKeyLevelPips: 8,
    closes: buildCloses([1.2700, 1.2685, 1.2660, 1.2648, 1.2670, 1.2655, 1.2634, 1.2620, 1.2608, 1.2595]),
    entry: 1.2634,
    stop: 1.2662,
    target: 1.2560,
    confluences: [
      { key: "trend", label: "Trend alignment (HTF + LTF agree)", points: 20, active: true },
      { key: "fib", label: "Fibonacci 61.8% retracement", points: 15, active: true },
      { key: "sd", label: "Supply/demand zone reaction", points: 20, active: false },
      { key: "sr", label: "Prior support / resistance", points: 15, active: true },
      { key: "ema", label: "200 EMA bounce", points: 10, active: false },
      { key: "rsi", label: "RSI divergence", points: 10, active: true },
      { key: "macd", label: "MACD cross", points: 5, active: true },
      { key: "volume", label: "Volume spike on reversal", points: 10, active: false },
    ],
  },
  {
    id: "USDJPY",
    name: "USD/JPY",
    price: 156.42,
    trend: "Neutral",
    momentum: "Weak",
    supportPrice: 155.10,
    resistancePrice: 157.80,
    fib618: 156.30,
    newsRisk: "Medium",
    distanceToKeyLevelPips: 22,
    closes: buildCloses([155.10, 155.60, 156.10, 156.55, 156.80, 156.60, 156.42, 156.35, 156.50, 156.44]),
    entry: 156.42,
    stop: 155.90,
    target: 157.60,
    confluences: [
      { key: "trend", label: "Trend alignment (HTF + LTF agree)", points: 20, active: false },
      { key: "fib", label: "Fibonacci 61.8% retracement", points: 15, active: true },
      { key: "sd", label: "Supply/demand zone reaction", points: 20, active: false },
      { key: "sr", label: "Prior support / resistance", points: 15, active: false },
      { key: "ema", label: "200 EMA bounce", points: 10, active: true },
      { key: "rsi", label: "RSI divergence", points: 10, active: false },
      { key: "macd", label: "MACD cross", points: 5, active: false },
      { key: "volume", label: "Volume spike on reversal", points: 10, active: false },
    ],
  },
  {
    id: "AUDUSD",
    name: "AUD/USD",
    price: 0.6612,
    trend: "Bullish",
    momentum: "Strong",
    supportPrice: 0.6550,
    resistancePrice: 0.6660,
    fib618: 0.6598,
    newsRisk: "Low",
    distanceToKeyLevelPips: 48,
    closes: buildCloses([0.6550, 0.6565, 0.6580, 0.6598, 0.6590, 0.6605, 0.6612, 0.6620, 0.6615, 0.6628]),
    entry: 0.6612,
    stop: 0.6588,
    target: 0.6658,
    confluences: [
      { key: "trend", label: "Trend alignment (HTF + LTF agree)", points: 20, active: true },
      { key: "fib", label: "Fibonacci 61.8% retracement", points: 15, active: true },
      { key: "sd", label: "Supply/demand zone reaction", points: 20, active: true },
      { key: "sr", label: "Prior support / resistance", points: 15, active: false },
      { key: "ema", label: "200 EMA bounce", points: 10, active: true },
      { key: "rsi", label: "RSI divergence", points: 10, active: true },
      { key: "macd", label: "MACD cross", points: 5, active: true },
      { key: "volume", label: "Volume spike on reversal", points: 10, active: true },
    ],
  },
];

// Attach a full OHLC candle history to each mock pair for the
// candlestick chart view (doesn't affect the hand-set confluences above).
// News risk is also computed live from the real macro calendar, since
// that only depends on the current date — not on price data — so demo
// mode gets an accurate reading with zero API calls.
demoPairs.forEach((p) => {
  p.candles = generateMockCandles(p.id, p.price);

  const risk = getNewsRisk(p.id);
  p.newsRisk = risk.level;
  p.newsRiskLabel = risk.label;
  p.newsRiskNextEvent = risk.nextEvent;

  // Real pattern detection against the generated candle history, same
  // function used in live mode — so demo mode isn't faking this either.
  const pattern = detectPattern(p.candles);
  p.chartPattern = pattern;
  const patternActive =
    !!pattern &&
    pattern.status === "confirmed" &&
    ((p.trend === "Bullish" && pattern.direction === "bullish") || (p.trend === "Bearish" && pattern.direction === "bearish"));
  p.confluences.push({
    key: "pattern",
    label: pattern ? `Chart pattern: ${pattern.type}` : "Chart pattern",
    points: 15,
    active: patternActive,
  });
});

// The one sanctioned way to ask "does this pair have a bundled demo
// profile?" Returns null, explicitly, rather than undefined, so a
// caller that forgets to check is more likely to notice (null is not
// silently .filter()-able the way undefined property access is) —
// still not a substitute for actually checking; see App.jsx for how
// the result is used to render a real "Demo profile unavailable" state
// instead of attempting to diagnose a pair that isn't there.
export function findDemoPair(pairId) {
  return demoPairs.find((p) => p.id === pairId) ?? null;
}
