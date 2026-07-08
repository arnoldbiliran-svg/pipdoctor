// The "judgment" layer: turns raw confluence signals into a bias, a
// confidence score, a trade-quality rating, a plain-English readout,
// and a risk level. Weights here are illustrative starting points —
// meant to be replaced by weights derived from real backtests over time.

export function diagnose(pair) {
  const active = pair.confluences.filter((c) => c.active);
  const rawScore = active.reduce((sum, c) => sum + c.points, 0);
  const confidence = Math.min(100, rawScore);

  const bias = deriveBias(pair.trend, confidence);
  const stars = deriveStars(confidence);
  const action = deriveAction(bias, confidence);
  const riskLevel = deriveRisk(pair);
  const explanation = buildExplanation(pair, active, bias, confidence);

  return { confidence, bias, stars, action, riskLevel, explanation, active };
}

function deriveBias(trend, confidence) {
  if (confidence < 40) return "Neutral";
  if (trend === "Bullish") return "Bullish";
  if (trend === "Bearish") return "Bearish";
  return "Neutral";
}

function deriveStars(confidence) {
  if (confidence >= 85) return 5;
  if (confidence >= 70) return 4;
  if (confidence >= 55) return 3;
  if (confidence >= 40) return 2;
  return 1;
}

function deriveAction(bias, confidence) {
  if (bias === "Bullish" && confidence >= 70) return "Look for buying opportunities on pullbacks.";
  if (bias === "Bullish") return "Bullish lean, but wait for confirmation before entering.";
  if (bias === "Bearish" && confidence >= 70) return "Look for selling opportunities on rallies.";
  if (bias === "Bearish") return "Bearish lean, but wait for confirmation before entering.";
  return "Stand aside — signals are mixed or contradictory.";
}

function deriveRisk(pair) {
  if (pair.newsRisk === "High" || pair.distanceToKeyLevelPips <= 10) return "High";
  if (pair.newsRisk === "Medium") return "Medium";
  return "Low";
}

function buildExplanation(pair, active, bias, confidence) {
  if (active.length === 0) {
    return `${pair.name} has no aligned signals right now. There isn't enough evidence to form a confident read either direction.`;
  }
  const names = active.map((c) => c.label.split(" (")[0].toLowerCase());
  const list =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

  return `${pair.name} is showing a ${bias.toLowerCase()} read with ${active.length} aligned signal${
    active.length === 1 ? "" : "s"
  }: ${list}. That combination lands at ${confidence}% confidence on the current scoring model — treat it as a weighted opinion, not a guarantee.`;
}

// Position sizing helper for the Prescription panel.
export function calcPositionSize({ accountSize, riskPercent, stopPips, pipValuePerLot = 10 }) {
  const maxLoss = accountSize * (riskPercent / 100);
  const lotSize = stopPips > 0 ? maxLoss / (stopPips * pipValuePerLot) : 0;
  return {
    maxLoss: round2(maxLoss),
    lotSize: round2(lotSize),
  };
}

export function calcRR(entry, stop, target, trend) {
  const risk = Math.abs(entry - stop);
  const reward = Math.abs(target - entry);
  if (risk === 0) return 0;
  return round2(reward / risk);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
