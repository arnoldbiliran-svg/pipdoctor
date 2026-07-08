import PulseMonitor from "./PulseMonitor.jsx";

export default function Header({
  pairs,
  selectedId,
  onSelect,
  confidence,
  bias,
  live,
  onToggleLive,
  onRefresh,
  loading,
}) {
  return (
    <header className="app-header">
      <div>
        <div className="brand">
          <span className="brand-mark">RX</span>
          <h1>PipDoctor</h1>
        </div>
        <div className="brand-sub">AI market diagnostics — confluence-based read, not a prediction.</div>
      </div>

      <div className="pair-controls">
        <div className="pair-controls-row">
          <select
            className="pair-select"
            value={selectedId}
            onChange={(e) => onSelect(e.target.value)}
            aria-label="Select currency pair"
          >
            {pairs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`mode-toggle ${live ? "is-live" : ""}`}
            onClick={() => onToggleLive(!live)}
            aria-pressed={live}
          >
            {live ? "● Live" : "○ Demo"}
          </button>

          {live && (
            <button type="button" className="refresh-btn" onClick={onRefresh} disabled={loading}>
              {loading ? "…" : "Refresh"}
            </button>
          )}
        </div>
        <PulseMonitor confidence={confidence} bias={bias} />
      </div>
    </header>
  );
}
