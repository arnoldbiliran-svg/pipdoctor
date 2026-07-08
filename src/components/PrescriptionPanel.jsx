import { useState, useMemo } from "react";
import { calcPositionSize, calcRR } from "../engine/diagnosticEngine.js";

export default function PrescriptionPanel({ pair }) {
  const [accountSize, setAccountSize] = useState(5000);
  const [riskPercent, setRiskPercent] = useState(1);

  const stopDistance = Math.abs(pair.entry - pair.stop);
  const isJpy = pair.id.includes("JPY");
  const pipSize = isJpy ? 0.01 : 0.0001;
  const stopPips = Math.round(stopDistance / pipSize);
  const pipValuePerLot = isJpy ? 6.7 : 10; // rough illustrative values only

  const { maxLoss, lotSize } = useMemo(
    () => calcPositionSize({ accountSize, riskPercent, stopPips, pipValuePerLot }),
    [accountSize, riskPercent, stopPips, pipValuePerLot]
  );

  const rr = calcRR(pair.entry, pair.stop, pair.target);

  return (
    <section className="panel" style={{ gridColumn: "2 / -1" }}>
      <h2 className="panel-title">Prescription</h2>

      <div className="rx-grid">
        <div className="rx-item">
          <div className="label">Entry</div>
          <div className="value mono">{pair.entry}</div>
        </div>
        <div className="rx-item">
          <div className="label">Stop loss</div>
          <div className="value mono">{pair.stop}</div>
        </div>
        <div className="rx-item">
          <div className="label">Take profit</div>
          <div className="value mono">{pair.target}</div>
        </div>
        <div className="rx-item">
          <div className="label">Stop distance</div>
          <div className="value mono">{stopPips} pips</div>
        </div>
        <div className="rx-item">
          <div className="label">Risk : reward</div>
          <div className="value mono">1 : {rr}</div>
        </div>
        <div className="rx-item">
          <div className="label">Max loss</div>
          <div className="value mono">${maxLoss}</div>
        </div>
        <div className="rx-item">
          <div className="label">Suggested lot size</div>
          <div className="value mono">{lotSize}</div>
        </div>
      </div>

      <div className="rx-controls">
        <label className="rx-field">
          Account size (USD)
          <input
            type="number"
            min="0"
            value={accountSize}
            onChange={(e) => setAccountSize(Number(e.target.value) || 0)}
          />
        </label>
        <label className="rx-field">
          Risk per trade (%)
          <input
            type="number"
            min="0"
            step="0.1"
            value={riskPercent}
            onChange={(e) => setRiskPercent(Number(e.target.value) || 0)}
          />
        </label>
      </div>
    </section>
  );
}
