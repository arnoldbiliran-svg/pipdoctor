import { useState } from "react";
import { pairMeta } from "../data/pairs.js";
import { fetchCandles, MarketDataError } from "../data/twelveDataClient.js";
import { runBacktest } from "../analysis/backtest.js";

export default function BacktestPanel() {
  const [pairId, setPairId] = useState(pairMeta[0].id);
  const [candleCount, setCandleCount] = useState(500);
  const [threshold, setThreshold] = useState(50);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const meta = pairMeta.find((p) => p.id === pairId);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    setResult(null);
    // Let the "running" state paint before the heavy loop blocks the thread.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const candles = await fetchCandles(meta.symbol, "1h", candleCount);
      const outcome = runBacktest(candles, meta.id, meta.name, { confidenceThreshold: threshold });
      setResult(outcome);
    } catch (err) {
      setError(err instanceof MarketDataError ? err.message : "Backtest failed to run.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="backtest">
      <section className="panel">
        <h2 className="panel-title">Run a backtest</h2>
        <p className="diagnosis-text" style={{ marginTop: 0 }}>
          Replays the confluence engine bar-by-bar over real historical candles, using only data available at
          each point, then checks whether price hit the target or the stop first. No spread, slippage, or
          commission is modeled — treat the numbers as directional, not exact.
        </p>

        <div className="rx-controls" style={{ borderTop: "none", paddingTop: 0, marginTop: 14 }}>
          <label className="rx-field">
            Pair
            <select className="pair-select" style={{ width: 140 }} value={pairId} onChange={(e) => setPairId(e.target.value)}>
              {pairMeta.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="rx-field">
            Candles (1h each)
            <select
              className="pair-select"
              style={{ width: 100 }}
              value={candleCount}
              onChange={(e) => setCandleCount(Number(e.target.value))}
            >
              <option value={300}>300</option>
              <option value={500}>500</option>
              <option value={800}>800</option>
            </select>
          </label>

          <label className="rx-field">
            Min confidence to take a signal
            <input type="number" min="0" max="100" value={threshold} onChange={(e) => setThreshold(Number(e.target.value) || 0)} />
          </label>
        </div>

        <button type="button" className="log-btn" style={{ marginTop: 16 }} onClick={handleRun} disabled={running}>
          {running ? "Running…" : "Run backtest"}
        </button>

        {error && <div className="status-banner status-error" style={{ marginTop: 14 }}>{error}</div>}
      </section>

      {result && (
        <>
          <section className="panel">
            <h2 className="panel-title">Summary</h2>
            <div className="rx-grid">
              <div className="rx-item">
                <div className="label">Signals taken</div>
                <div className="value mono">{result.summary.totalSignals}</div>
              </div>
              <div className="rx-item">
                <div className="label">Wins</div>
                <div className="value mono" style={{ color: "var(--pulse-green)" }}>{result.summary.wins}</div>
              </div>
              <div className="rx-item">
                <div className="label">Losses</div>
                <div className="value mono" style={{ color: "var(--risk-coral)" }}>{result.summary.losses}</div>
              </div>
              <div className="rx-item">
                <div className="label">Timed out</div>
                <div className="value mono">{result.summary.timeouts}</div>
              </div>
              <div className="rx-item">
                <div className="label">Win rate</div>
                <div className="value mono">{result.summary.winRate === null ? "—" : `${result.summary.winRate}%`}</div>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">Win rate by confidence bucket</h2>
            {result.summary.buckets.every((b) => b.count === 0) ? (
              <p className="diagnosis-text">No signals fired at this threshold over this window — try lowering the threshold or increasing candle count.</p>
            ) : (
              result.summary.buckets.map((b) => (
                <div className="vital-row" key={b.label}>
                  <div className="vital-label">
                    {b.label} confidence — {b.count} signal{b.count === 1 ? "" : "s"}
                  </div>
                  <div className="vital-value mono">{b.winRate === null ? "—" : `${b.winRate}%`}</div>
                  {b.winRate !== null && (
                    <div className="meter">
                      <div className="meter-fill" style={{ width: `${b.winRate}%` }} />
                    </div>
                  )}
                </div>
              ))
            )}
            <p className="diagnosis-text" style={{ marginTop: 12 }}>
              If win rate doesn't clearly rise with the confidence bucket, that's a real signal the current
              point weights in <code>diagnosticEngine.js</code> aren't tracking what actually matters yet —
              exactly the kind of thing this is meant to surface.
            </p>
          </section>

          <section className="panel">
            <h2 className="panel-title">Trade log ({result.trades.length})</h2>
            <div className="backtest-trade-list">
              {result.trades.map((t, idx) => (
                <div className="confluence-item" key={idx}>
                  <span className="confluence-label">
                    <span className={`flag ${t.outcome === "win" ? "on" : "off"}`}>
                      {t.outcome === "win" ? "✓" : t.outcome === "loss" ? "✕" : "…"}
                    </span>
                    {t.time} — {t.bias} @ {t.confidence}%
                  </span>
                  <span className="confluence-points">{t.outcome}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
