function trendClass(trend) {
  if (trend === "Bullish") return "bullish";
  if (trend === "Bearish") return "bearish";
  return "neutral";
}

function momentumWidth(momentum) {
  if (momentum === "Strong") return 90;
  if (momentum === "Moderate") return 60;
  return 30;
}

export default function VitalsPanel({ pair, confidence }) {
  return (
    <section className="panel panel-vitals">
      <h2 className="panel-title">Vitals</h2>

      <div className="vital-row">
        <div className="vital-label">Trend</div>
        <div className={`vital-value ${trendClass(pair.trend)}`}>{pair.trend}</div>
      </div>

      <div className="vital-row">
        <div className="vital-label">Momentum</div>
        <div className="vital-value">{pair.momentum}</div>
        <div className="meter">
          <div className="meter-fill" style={{ width: `${momentumWidth(pair.momentum)}%` }} />
        </div>
      </div>

      <div className="vital-row">
        <div className="vital-label">Confidence</div>
        <div className="vital-value mono">{confidence}%</div>
        <div className="meter">
          <div className="meter-fill" style={{ width: `${confidence}%` }} />
        </div>
      </div>

      <div className="vital-row">
        <div className="vital-label">Support</div>
        <div className="vital-value mono">{pair.supportPrice}</div>
      </div>

      <div className="vital-row">
        <div className="vital-label">Resistance</div>
        <div className="vital-value mono">{pair.resistancePrice}</div>
      </div>

      <div className="vital-row" style={{ marginBottom: 0 }}>
        <div className="vital-label">News risk</div>
        <div
          className={`vital-value ${
            pair.newsRisk === "Low" ? "bullish" : pair.newsRisk === "Medium" ? "neutral" : pair.newsRisk === "High" ? "bearish" : ""
          }`}
        >
          {pair.newsRisk}
        </div>
        {pair.newsRiskLabel && (
          <div className="vital-label" style={{ marginTop: 4 }}>
            {pair.newsRiskLabel}
          </div>
        )}
        {!pair.newsRiskLabel && pair.newsRiskNextEvent && (
          <div className="vital-label" style={{ marginTop: 4 }}>
            Next: {pair.newsRiskNextEvent.label} —{" "}
            {new Date(pair.newsRiskNextEvent.date).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        )}
      </div>
    </section>
  );
}
