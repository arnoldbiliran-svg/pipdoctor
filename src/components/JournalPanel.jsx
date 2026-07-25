const OUTCOMES = ["pending", "win", "loss", "breakeven"];

function OutcomeButtons({ entry, onUpdate }) {
  return (
    <div className="outcome-buttons">
      {OUTCOMES.map((o) => {
        const isActive = entry.outcome === o;
        return (
          <button
            key={o}
            type="button"
            className={`outcome-btn outcome-${o}${isActive ? " is-active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onUpdate(entry.id, { outcome: o, closedAt: o === "pending" ? null : new Date().toISOString() })}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export default function JournalPanel({ entries, stats, onUpdate, onDelete, onCheckPending, checking, checkMessage }) {
  const pendingCount = entries.filter((e) => e.outcome === "pending").length;

  return (
    <div className="journal">
      <div className="journal-stats panel">
        <div className="rx-item">
          <div className="label">Logged</div>
          <div className="value mono">{stats.total}</div>
        </div>
        <div className="rx-item">
          <div className="label">Closed</div>
          <div className="value mono">{stats.closed}</div>
        </div>
        <div className="rx-item">
          <div className="label">Wins</div>
          <div className="value mono" style={{ color: "var(--pulse-green)" }}>{stats.wins}</div>
        </div>
        <div className="rx-item">
          <div className="label">Losses</div>
          <div className="value mono" style={{ color: "var(--risk-coral)" }}>{stats.losses}</div>
        </div>
        <div className="rx-item">
          <div className="label">Win rate</div>
          <div className="value mono">{stats.winRate === null ? "—" : `${stats.winRate}%`}</div>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="panel">
          <button type="button" className="log-btn" onClick={onCheckPending} disabled={checking}>
            {checking ? "Checking…" : `Check pending entries (${pendingCount})`}
          </button>
          <p className="diagnosis-text" style={{ marginTop: 10, marginBottom: 0 }}>
            Fetches fresh candles and marks any entry Win/Loss if price has touched its target or stop since
            it was logged. Only works for setups logged in Live mode — demo entries have no real price to
            check against.
          </p>
          {checkMessage && (
            <div className="status-banner status-ok" style={{ marginTop: 12 }}>
              {checkMessage}
            </div>
          )}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="panel journal-empty">
          Nothing logged yet. Go to the Diagnose tab and click "Log this setup" on a diagnosis you want to track.
        </div>
      ) : (
        <div className="journal-list">
          {entries.map((e) => (
            <div className="panel journal-entry" key={e.id}>
              <div className="journal-entry-head">
                <div>
                  <span className={`diagnosis-badge ${e.bias.toLowerCase()}`} style={{ marginRight: 10 }}>
                    {e.bias}
                  </span>
                  <span className="mono">{e.pairName}</span>
                  <span className="vital-label" style={{ marginLeft: 10 }}>
                    {new Date(e.loggedAt).toLocaleString()}
                    {e.dataMode === "demo" ? " · demo" : ""}
                  </span>
                </div>
                <button type="button" className="delete-btn" onClick={() => onDelete(e.id)} aria-label="Delete entry">
                  ✕
                </button>
              </div>

              <div className="rx-grid" style={{ marginTop: 10 }}>
                <div className="rx-item">
                  <div className="label">Confidence</div>
                  <div className="value mono">{e.confidence}%</div>
                </div>
                <div className="rx-item">
                  <div className="label">Entry</div>
                  <div className="value mono">{e.entry}</div>
                </div>
                <div className="rx-item">
                  <div className="label">Stop</div>
                  <div className="value mono">{e.stop}</div>
                </div>
                <div className="rx-item">
                  <div className="label">Target</div>
                  <div className="value mono">{e.target}</div>
                </div>
              </div>

              {e.prescription && (
                <div className={`rx-recommendation ${e.prescription.color}`} style={{ marginTop: 10 }}>
                  {e.prescription.displayText}
                  {e.prescription.riskFlag ? " ⚠ Elevated risk at time of logging." : ""}
                </div>
              )}

              <div className="vital-label" style={{ marginTop: 10, marginBottom: 4 }}>
                Signals: {e.activeConfluenceLabels.join(", ") || "none"}
              </div>

              <OutcomeButtons entry={e} onUpdate={onUpdate} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
