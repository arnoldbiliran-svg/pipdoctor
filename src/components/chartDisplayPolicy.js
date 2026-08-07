// Chart Display Policy
//
// Presentation rules for the candlestick chart, kept in one place rather
// than scattered as magic numbers through CandlestickChart.jsx. Nothing
// here affects what's plotted (coordinate math, indicators, pattern
// detection) — only how large/spaced candles render.
//
// minCandleWidth/maxCandleWidth are not enforced by anything yet — no
// zoom control exists in this phase — but are defined now so that when
// one is added, it clamps against a policy that already exists rather
// than a bound invented at the same time as the feature. The naming is
// deliberate: defaultCandleWidth is written as the value used once a
// dataset is large enough to need scrolling, which doubles as prep for
// a possible future "expand to fill available space when the dataset is
// small, otherwise hold this width and scroll" behavior — not built
// yet, but the name shouldn't need to change if it is.
export const ChartDisplayPolicy = {
  defaultCandleWidth: 9,
  defaultCandleGap: 4,
  minCandleWidth: 4,
  maxCandleWidth: 24,
  // Genuine empty space reserved after the newest candle (and past the
  // level-line label area), so the initial scroll position leaves
  // breathing room instead of landing flush against the edge.
  rightBreathingRoomPx: 48,
};
