import { ema } from "../analysis/indicators.js";

const CANDLE_W = 7;
const CANDLE_GAP = 3;
const CHART_H = 640;
const PAD_TOP = 28;
const PAD_BOTTOM = 28;
const RIGHT_MARGIN = 160;

function buildYScale(min, max) {
  const span = max - min || 1;
  const usable = CHART_H - PAD_TOP - PAD_BOTTOM;
  return (v) => PAD_TOP + usable * (1 - (v - min) / span);
}

export default function CandlestickChart({ pair }) {
  const candles = pair.candles || [];
  if (candles.length === 0) {
    return <p className="diagnosis-text">No candle history available for this pair yet.</p>;
  }

  const closes = candles.map((c) => c.close);
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);

  const levelValues = [pair.supportPrice, pair.resistancePrice, pair.fib618, pair.entry, pair.stop, pair.target].filter(
    (v) => typeof v === "number" && !Number.isNaN(v)
  );
  const allValues = [...candles.flatMap((c) => [c.high, c.low]), ...levelValues];
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const y = buildYScale(min, max);

  const totalWidth = candles.length * (CANDLE_W + CANDLE_GAP) + RIGHT_MARGIN + 10;
  const xFor = (i) => 10 + i * (CANDLE_W + CANDLE_GAP);

  function levelLine(price, label, color, dash) {
    if (typeof price !== "number") return null;
    const yy = y(price);
    return (
      <g key={label}>
        <line x1={0} x2={totalWidth - RIGHT_MARGIN + 8} y1={yy} y2={yy} stroke={color} strokeWidth="1" strokeDasharray={dash} />
        <text x={totalWidth - RIGHT_MARGIN + 12} y={yy + 4} fontSize="10" fill={color} fontFamily="IBM Plex Mono, monospace">
          {label}
        </text>
      </g>
    );
  }

  function emaPath(values, color, opacity = 1) {
    const offset = closes.length - values.length;
    const pts = values.map((v, idx) => `${xFor(idx + offset) + CANDLE_W / 2},${y(v)}`).join(" ");
    return <polyline fill="none" stroke={color} strokeWidth="1.5" strokeOpacity={opacity} points={pts} />;
  }

  // Pattern point indices are computed against whatever candle array
  // was fed to the detector, which may be longer than what's actually
  // rendered here (buildLivePair truncates for storage). Matching by
  // `time` instead of raw index keeps the overlay correct regardless.
  const pattern = pair.chartPattern;
  let patternOverlay = null;
  if (pattern) {
    const timeIndex = new Map(candles.map((c, i) => [c.time, i]));
    const mapped = pattern.points.map((p) => ({ ...p, chartIndex: timeIndex.get(p.time) })).filter((p) => p.chartIndex !== undefined);
    if (mapped.length >= 2) patternOverlay = mapped;
  }

  return (
    <div className="candlestick-scroll">
      <svg width={totalWidth} height={CHART_H}>
        {levelLine(pair.resistancePrice, `R ${pair.resistancePrice}`, "#FF6B6A", "4 4")}
        {levelLine(pair.supportPrice, `S ${pair.supportPrice}`, "#34D399", "4 4")}
        {levelLine(pair.fib618, `Fib 61.8% ${pair.fib618}`, "#F5A623", "2 5")}
        {levelLine(pair.entry, `Entry ${pair.entry}`, "#E8F3F1", "none")}
        {levelLine(pair.stop, `Stop ${pair.stop}`, "#FF6B6A", "1 3")}
        {levelLine(pair.target, `Target ${pair.target}`, "#34D399", "1 3")}

        {emaPath(ema20, "#7FA39C", 0.9)}
        {emaPath(ema50, "#F5A623", 0.5)}

        {candles.map((c, i) => {
          const bullish = c.close >= c.open;
          const color = bullish ? "#34D399" : "#FF6B6A";
          const x = xFor(i);
          const bodyTop = y(Math.max(c.open, c.close));
          const bodyBottom = y(Math.min(c.open, c.close));
          const isLast = i === candles.length - 1;
          return (
            <g key={c.time + i}>
              <line x1={x + CANDLE_W / 2} x2={x + CANDLE_W / 2} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1" />
              <rect
                x={x}
                y={bodyTop}
                width={CANDLE_W}
                height={Math.max(1, bodyBottom - bodyTop)}
                fill={color}
                stroke={isLast ? "#E8F3F1" : "none"}
                strokeWidth={isLast ? 1.5 : 0}
              />
            </g>
          );
        })}

        {patternOverlay && (
          <g>
            <polyline
              fill="none"
              stroke="#8B5CF6"
              strokeWidth="1.75"
              strokeDasharray="3 2"
              points={patternOverlay.map((p) => `${xFor(p.chartIndex) + CANDLE_W / 2},${y(p.price)}`).join(" ")}
            />
            {patternOverlay.map((p, i) => (
              <circle key={i} cx={xFor(p.chartIndex) + CANDLE_W / 2} cy={y(p.price)} r="4" fill="#8B5CF6" stroke="#E8F3F1" strokeWidth="1" />
            ))}
            {typeof pattern.neckline === "number" && (
              <line
                x1={xFor(patternOverlay[0].chartIndex)}
                x2={totalWidth - RIGHT_MARGIN + 8}
                y1={y(pattern.neckline)}
                y2={y(pattern.neckline)}
                stroke="#8B5CF6"
                strokeWidth="1.5"
                strokeDasharray="6 3"
                opacity="0.9"
              />
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
