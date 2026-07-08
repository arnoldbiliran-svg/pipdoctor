// The signature element: an ECG-style line whose speed reflects how
// confident the current diagnosis is. Higher confidence -> faster sweep.
export default function PulseMonitor({ confidence, bias }) {
  const duration = Math.max(0.7, 2.6 - confidence / 45).toFixed(2);
  const color =
    bias === "Bullish" ? "var(--pulse-green)" : bias === "Bearish" ? "var(--risk-coral)" : "var(--caution-amber)";

  return (
    <div className="pulse-monitor" aria-hidden="true">
      <svg viewBox="0 0 400 40" preserveAspectRatio="none">
        <polyline
          className="pulse-line"
          style={{ stroke: color, animationDuration: `${duration}s` }}
          points="0,20 60,20 75,6 88,34 100,20 160,20 175,4 190,36 202,20 400,20 460,20 475,6 488,34 500,20"
        />
      </svg>
    </div>
  );
}
