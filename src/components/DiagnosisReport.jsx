import { useEffect, useState } from "react";

function Stars({ count }) {
  const total = 5;
  return (
    <div className="stars" aria-label={`${count} out of ${total} stars`}>
      {"★".repeat(count)}
      <span className="dim">{"★".repeat(total - count)}</span>
    </div>
  );
}

// Case History v1's trend is phrased in plain language here rather than
// surfacing its raw value directly — "insufficient-data" (fewer than two
// prior observations) simply means nothing is shown yet. See ADR-006.
function trendPhrase(trend) {
  if (trend === "improving") return "improving";
  if (trend === "deteriorating") return "declining";
  if (trend === "stable") return "holding steady";
  return null;
}

export default function DiagnosisReport({ diagnosis, onLog, onViewJournal, caseHistory = null }) {
  const [isLogging, setIsLogging] = useState(false);
  const [logged, setLogged] = useState(false);
  const badgeClass = diagnosis.bias.toLowerCase();
  const isNeutral = diagnosis.bias === "Neutral";
  useEffect(() => {
    setLogged(false);
  }, [diagnosis]);
  const handleLog = async () => {
  if (logged || isLogging || isNeutral) return;

  setIsLogging(true);

  try {
    // Ready for future async journal/database saves.
    await Promise.resolve(onLog());

    // Small delay so the user sees "Logging..."
    await new Promise(resolve => setTimeout(resolve, 400));

    setLogged(true);
  } finally {
    setIsLogging(false);
  }
  };

  // Opportunity Lookup v1 — exact-match only, informational. This never
  // disables the button or changes logging behavior; it only tells the
  // trader this exact Opportunity Identity already has journal history.
  // Case History v1 (ADR-006) enriches this same indicator with a
  // confidence trend across those prior entries; it introduces no new
  // UI surface of its own.
  const existingLogCount = caseHistory?.events.length ?? 0;
  const showAlreadyLoggedNote = !isNeutral && !logged && existingLogCount > 0;
  const trend = trendPhrase(caseHistory?.trend);

  return (
    <section className="panel panel-diagnosis">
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

      {showAlreadyLoggedNote && (
        <p
          className="diagnosis-text"
          style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 8, marginBottom: 0 }}
        >
          You've already logged this opportunity {existingLogCount}{" "}
          {existingLogCount === 1 ? "time" : "times"} before
          {trend ? ` — confidence has been ${trend} since the last log` : ""}. Logging again
          adds a new, separate entry — it won't merge with the existing one.
        </p>
      )}

      {!logged && (
        <button
          type="button"
          className="log-btn log-btn-primary"
          onClick={handleLog}
          disabled={isNeutral || isLogging}
          title={isNeutral ? "Neutral setups have no directional trade to track" : undefined}
        >
          {isLogging ? "Logging..." : isNeutral ? "Neutral — nothing to log" : "+ Log this setup"}
        </button>
      )}

      {logged && (
        <div className="log-confirm">
          <span className="log-confirm-check">✓ Logged</span>
          {onViewJournal && (
            <button type="button" className="log-confirm-link" onClick={onViewJournal}>
              View in Journal →
            </button>
          )}
        </div>
      )}

      {isNeutral && (
        <p className="diagnosis-text" style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 8, marginBottom: 0 }}>
          A Neutral read has no real directional trade behind it — the entry/stop/target shown in Prescription
          are leftover trend-based math, not an actual recommendation. Nothing worth journaling here.
        </p>
      )}
    </section>
  );
}
