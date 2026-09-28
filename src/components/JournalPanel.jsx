import { useState } from "react";
import Modal from "./Modal.jsx";
import CandlestickChart from "./CandlestickChart.jsx";
import { buildHistoricalPair } from "../lib/chartSnapshot.js";

const OUTCOMES = ["pending", "win", "loss", "breakeven"];

// ADR-012: reuses the existing Modal + CandlestickChart exactly as
// ChartRead.jsx does for live pairs — no second chart renderer. Only
// rendered when the entry actually has a chartSnapshot; entries logged
// before ADR-012 simply don't get a "View Chart" button (see
// JournalPanel below), so this component never has to handle a missing
// snapshot itself.
function ViewChartButton({ entry }) {
  const [open, setOpen] = useState(false);
  const historicalPair = buildHistoricalPair(entry);
  if (!historicalPair) return null;

  return (
    <>
      <button type="button" className="refresh-btn" style={{ marginTop: 10 }} onClick={() => setOpen(true)}>
        View chart
      </button>

      {open && (
        <Modal title={`${entry.pairName} — Historical chart`} onClose={() => setOpen(false)}>
          <CandlestickChart pair={historicalPair} />
          <p className="scroll-hint">← scroll horizontally to see the full candle history →</p>

          <div className="chart-legend" style={{ marginTop: 14 }}>
            <span><span className="swatch" style={{ background: "#7FA39C" }} /> EMA20</span>
            <span><span className="swatch" style={{ background: "#F5A623" }} /> EMA50</span>
            <span><span className="swatch" style={{ background: "#34D399" }} /> Support / Target</span>
            <span><span className="swatch" style={{ background: "#FF6B6A" }} /> Resistance / Stop</span>
            {historicalPair.chartPattern && (
              <span><span className="swatch" style={{ background: "#8B5CF6" }} /> Detected pattern</span>
            )}
          </div>

          {historicalPair.chartPattern ? (
            <div className="modal-signals">
              <h3 className="panel-title" style={{ marginTop: 18 }}>Detected chart pattern (at logging time)</h3>
              <div className="pattern-summary">
                <span
                  className={`diagnosis-badge ${
                    historicalPair.chartPattern.direction === "bearish"
                      ? "bearish"
                      : historicalPair.chartPattern.direction === "bullish"
                      ? "bullish"
                      : "neutral"
                  }`}
                >
                  {historicalPair.chartPattern.type}
                </span>
                <span className="pattern-status">
                  {historicalPair.chartPattern.status === "confirmed" ? "✓ Confirmed" : "… Still forming"}
                </span>
              </div>
            </div>
          ) : (
            <div className="modal-signals">
              <h3 className="panel-title" style={{ marginTop: 18 }}>Detected chart pattern (at logging time)</h3>
              <p className="diagnosis-text">No pattern was detected when this setup was logged.</p>
            </div>
          )}

          {entry.chartSnapshot?.postCandles && (
            <p className="diagnosis-text" style={{ color: "var(--text-faint)", fontSize: 11.5, marginTop: 10 }}>
              Includes price action captured after this entry was logged.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}

// ADR-012: these buttons are metadata-only — outcome + closedAt, exactly
// as before ADR-012. They intentionally do NOT pass postCandles and do
// NOT fetch candles. That's the automatic Live-review path's job (see
// App.jsx's handleCheckPending), which already has a freshly fetched
// candle batch in hand when it calls recordOutcome. Manually marking an
// entry here — including for demo-mode entries, which have no real price
// to check against at all — should never trigger a network call as a
// side effect of clicking a button.
function OutcomeButtons({ entry, onRecordOutcome }) {
  return (
    <div className="outcome-buttons">
      {OUTCOMES.map((o) => (
        <button
          key={o}
          type="button"
          className={`outcome-btn outcome-${o} ${entry.outcome === o ? "is-active" : ""}`}
          onClick={() => onRecordOutcome(entry.id, { outcome: o, closedAt: o === "pending" ? null : new Date().toISOString() })}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export default function JournalPanel({ entries, stats, onRecordOutcome, onDelete, onCheckPending, checking, checkMessage, checkProgress }) {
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
            {checking ? "Reviewing…" : `Review pending opportunities (${pendingCount})`}
          </button>
          <p className="diagnosis-text" style={{ marginTop: 10, marginBottom: 0 }}>
            Fetches fresh candles and marks any entry Win/Loss if price has touched its target or stop since
            it was logged. Only works for setups logged in Live mode — demo entries have no real price to
            check against.
          </p>
          {checkProgress && (
            <div className="check-progress" style={{ marginTop: 12 }}>
              <p className="check-progress-title">Reviewing pending opportunities…</p>
              <ul className="check-progress-list">
                {checkProgress.completed.map((item, i) => (
                  <li key={i} className={`check-progress-item ${item.status}`}>
                    {item.label} {item.status === "done" ? "✓" : "✕"}
                  </li>
                ))}
                {checkProgress.current && (
                  <li className="check-progress-item in-progress">Analyzing {checkProgress.current}…</li>
                )}
              </ul>
              <p className="check-progress-count">
                {checkProgress.completed.length} of {checkProgress.total} opportunities reviewed
              </p>
            </div>
          )}
          {!checkProgress && checkMessage && (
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

              <div className="vital-label" style={{ marginTop: 10, marginBottom: 4 }}>
                Signals: {e.activeConfluenceLabels.join(", ") || "none"}
              </div>

              <OutcomeButtons entry={e} onRecordOutcome={onRecordOutcome} />
              <ViewChartButton entry={e} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
