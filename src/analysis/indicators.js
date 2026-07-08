// Thin wrappers around the `technicalindicators` package, kept in one
// place so the rest of the app doesn't need to know its API shape.
import { EMA, RSI, MACD, ATR } from "technicalindicators";

export function ema(closes, period) {
  const values = EMA.calculate({ period, values: closes });
  return values; // shorter than `closes` by (period - 1); last item = current EMA
}

export function rsi(closes, period = 14) {
  return RSI.calculate({ period, values: closes });
}

export function macd(closes) {
  return MACD.calculate({
    values: closes,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
}

export function atr(candles, period = 14) {
  return ATR.calculate({
    period,
    high: candles.map((c) => c.high),
    low: candles.map((c) => c.low),
    close: candles.map((c) => c.close),
  });
}

export function last(arr) {
  return arr.length ? arr[arr.length - 1] : undefined;
}
