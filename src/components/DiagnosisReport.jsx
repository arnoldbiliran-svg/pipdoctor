import { useState } from "react";

function Stars({ count }) {
  const total = 5;
  return (
    <div className="stars" aria-label={`${count} out of ${total} stars`}>
      {"★".repeat(count)}
      <span className="dim">{"★".repeat(total - count)}</span>
    </div>
  );
}

export default function DiagnosisReport({ diagnosis, onLog }) {
  const [logged, setLogged] = useState(false);
  const badgeClass = diagnosis.bias.toLowerCase();
  const isNeutral = diagnosis.bias === "Neutral";

  const handleLog = () => {
    onLog();
    setLogged(true);
    setTimeout(() => setLogged(false), 2000);
  };

  return (
    <section className="panel">
      <h2 className="panel-title">Diagnosis</h2>

      <div className={`diagnosis-badge ${badgeClass}`}>{diagnosis.bias}</div>
      <Stars count={diagnosis.stars} />

      <p className="diagnosis-text">{diagnosis.explanation}</p>

      <div className="risk-line">
        <span className="vital-label">Suggested action</span>
      </div>
      <p className="diagnosis-text" style={{ marginTop: 4 }}>{diagnosis.action}</p>

      <div className="risk-line">
        <span className="vital-label">Risk level</span>
        <span
          className={`mono ${
            diagnosis.riskLevel === "Low" ? "vital-value bullish" : diagnosis.riskLevel === "Medium" ? "vital-value neutral" : "vital-value bearish"
          }`}
        >
          {diagnosis.riskLevel}
        </span>
      </div>

      <button type="button" className="log-btn" onClick={handleLog} disabled={isNeutral} title={isNeutral ? "Neutral setups have no directional trade to track" : undefined}>
        {logged ? "✓ Logged" : isNeutral ? "Neutral — nothing to log" : "+ Log this setup"}
      </button>
      {isNeutral && (
        <p className="diagnosis-text" style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 8, marginBottom: 0 }}>
          A Neutral read has no real directional trade behind it — the entry/stop/target shown in Prescription
          are leftover trend-based math, not an actual recommendation. Nothing worth journaling here.
        </p>
      )}
    </section>
  );
}
