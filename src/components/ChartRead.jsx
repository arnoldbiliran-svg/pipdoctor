import { useState } from "react";
import Modal from "./Modal.jsx";
import CandlestickChart from "./CandlestickChart.jsx";

const WIDTH = 640;
const HEIGHT = 260;
const PAD = 24;

function buildScale(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return (v) => HEIGHT - PAD - ((v - min) / span) * (HEIGHT - PAD * 2);
}

function Level({ y, label, color, dash = "4 4" }) {
  return (
    <g>
      <line x1={PAD} x2={WIDTH - PAD} y1={y} y2={y} stroke={color} strokeWidth="1.2" strokeDasharray={dash} />
      <text x={WIDTH - PAD + 4} y={y + 4} fontSize="10" fill={color} fontFamily="IBM Plex Mono, monospace">
        {label}
      </text>
    </g>
  );
}

export default function ChartRead({ pair, diagnosis }) {
  const [showCandles, setShowCandles] = useState(false);

  const allValues = [
    ...pair.closes,
    pair.supportPrice,
    pair.resistancePrice,
    pair.fib618,
    pair.entry,
    pair.stop,
    pair.target,
  ];
  const y = buildScale(allValues);
  const stepX = (WIDTH - PAD * 2) / (pair.closes.length - 1);

  const points = pair.closes.map((c, i) => `${PAD + i * stepX},${y(c)}`).join(" ");
  const lineColor = pair.trend === "Bullish" ? "var(--pulse-green)" : pair.trend === "Bearish" ? "var(--risk-coral)" : "var(--caution-amber)";

  return (
    <section className="panel chart-wrap panel-chart">
      <h2 className="panel-title">Chart read</h2>
      <svg viewBox={`0 0 ${WIDTH + 70} ${HEIGHT}`}>
        <Level y={y(pair.resistancePrice)} label={`R ${pair.resistancePrice}`} color="#FF6B6A" />
        <Level y={y(pair.supportPrice)} label={`S ${pair.supportPrice}`} color="#34D399" />
        <Level y={y(pair.fib618)} label={`Fib 61.8% ${pair.fib618}`} color="#F5A623" dash="2 5" />

        <polyline points={points} fill="none" stroke={lineColor} strokeWidth="2" />

        <Level y={y(pair.entry)} label={`Entry ${pair.entry}`} color="#E8F3F1" dash="none" />
        <Level y={y(pair.stop)} label={`Stop ${pair.stop}`} color="#FF6B6A" dash="1 3" />
        <Level y={y(pair.target)} label={`Target ${pair.target}`} color="#34D399" dash="1 3" />
      </svg>

      <div className="chart-legend">
        <span><span className="swatch" style={{ background: "#34D399" }} /> Support / Target</span>
        <span><span className="swatch" style={{ background: "#FF6B6A" }} /> Resistance / Stop</span>
        <span><span className="swatch" style={{ background: "#F5A623" }} /> Fibonacci 61.8%</span>
        <span><span className="swatch" style={{ background: "#E8F3F1" }} /> Entry</span>
      </div>

      <button type="button" className="refresh-btn" style={{ marginTop: 14, width: "100%" }} onClick={() => setShowCandles(true)}>
        Open candlestick view
      </button>

      {showCandles && (
        <Modal title={`${pair.name} — Candlestick view`} onClose={() => setShowCandles(false)}>
          <CandlestickChart pair={pair} />
          <p className="scroll-hint">← scroll horizontally to see the full candle history →</p>

          <div className="chart-legend" style={{ marginTop: 14 }}>
            <span><span className="swatch" style={{ background: "#7FA39C" }} /> EMA20</span>
            <span><span className="swatch" style={{ background: "#F5A623" }} /> EMA50</span>
            <span><span className="swatch" style={{ background: "#34D399" }} /> Support / Target</span>
            <span><span className="swatch" style={{ background: "#FF6B6A" }} /> Resistance / Stop</span>
            {pair.chartPattern && <span><span className="swatch" style={{ background: "#8B5CF6" }} /> Detected pattern</span>}
          </div>

          {pair.chartPattern ? (
            <div className="modal-signals">
              <h3 className="panel-title" style={{ marginTop: 18 }}>Detected chart pattern</h3>
              <div className="pattern-summary">
                <span className={`diagnosis-badge ${pair.chartPattern.direction === "bearish" ? "bearish" : pair.chartPattern.direction === "bullish" ? "bullish" : "neutral"}`}>
                  {pair.chartPattern.type}
                </span>
                <span className="pattern-status">{pair.chartPattern.status === "confirmed" ? "✓ Confirmed" : "… Still forming"}</span>
              </div>
              <p className="diagnosis-text">{pair.chartPattern.description}</p>
              <p className="diagnosis-text" style={{ color: "var(--text-faint)", fontSize: 11.5 }}>
                Geometric detection from swing highs/lows — a real technical read, but still a heuristic. It only
                counts toward the confidence score above when confirmed and aligned with the current trend.
              </p>
            </div>
          ) : (
            <div className="modal-signals">
              <h3 className="panel-title" style={{ marginTop: 18 }}>Detected chart pattern</h3>
              <p className="diagnosis-text">No double top/bottom, head & shoulders, or triangle pattern found in the visible history right now.</p>
            </div>
          )}

          {diagnosis && (
            <div className="modal-signals">
              <h3 className="panel-title" style={{ marginTop: 18 }}>Signals used in this diagnosis</h3>
              {diagnosis.active.length === 0 ? (
                <p className="diagnosis-text">No signals were active — that's why this came back Neutral.</p>
              ) : (
                diagnosis.active.map((c) => (
                  <div className="confluence-item" key={c.key}>
                    <span className="confluence-label">
                      <span className="flag on">✓</span>
                      {c.label}
                    </span>
                    <span className="confluence-points">+{c.points}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}
