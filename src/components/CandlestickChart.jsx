import { useEffect, useRef, useState } from "react";
import { ema } from "../analysis/indicators.js";
import { ChartDisplayPolicy } from "./chartDisplayPolicy.js";

const CHART_H = 440;
const PAD_TOP = 28;
const PAD_BOTTOM = 28;
const RIGHT_MARGIN = 160;

function buildYScale(min, max) {
  const span = max - min || 1;
  const usable = CHART_H - PAD_TOP - PAD_BOTTOM;
  return (v) => PAD_TOP + usable * (1 - (v - min) / span);
}

// Computes a scrollLeft for bringing a specific candle into view, not
// just "the last one" — kept separate from the effect that calls it so
// a future "open centered on the journal entry's candle" behavior can
// reuse this unchanged: pass that candle's index and align="center"
// instead of the newest candle's index and align="end". Nothing about
// today's "show the newest candle" use needs to change for that to
// work later.
function computeFocusScrollLeft(index, align, { candleW, candleGap, clientWidth }) {
  const candleCenterX = 10 + index * (candleW + candleGap) + candleW / 2;
  if (align === "center") {
    return candleCenterX - clientWidth / 2;
  }
  // align === "end": scrolling past the true content width is clamped
  // by the browser to the actual max — the breathing-room buffer lives
  // in totalWidth itself (see below), not in this calculation, so this
  // stays a plain "scroll as far right as content allows."
  return Number.MAX_SAFE_INTEGER;
}

export default function CandlestickChart({ pair, focusCandleIndex, focusAlign = "end" }) {
  // setCandleW is unused today (no zoom control exists yet) but is kept
  // rather than dropped — a future zoom feature or an auto-expand-when-
  // few-candles behavior calls this directly, no restructuring needed.
  const [candleW, setCandleW] = useState(ChartDisplayPolicy.defaultCandleWidth); // eslint-disable-line no-unused-vars
  const [candleGap] = useState(ChartDisplayPolicy.defaultCandleGap);
  const scrollRef = useRef(null);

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

  // contentWidth is where the last candle and its labels actually end.
  // totalWidth adds genuine empty space after that — breathing room, not
  // more label area — so the initial scroll position doesn't land flush
  // against the edge. Labels stay anchored to contentWidth, not
  // totalWidth, so they don't drift away from the last candle.
  const contentWidth = candles.length * (candleW + candleGap) + RIGHT_MARGIN + 10;
  const totalWidth = contentWidth + ChartDisplayPolicy.rightBreathingRoomPx;
  const xFor = (i) => 10 + i * (candleW + candleGap);

  // Focus on a specific candle when the chart opens — defaults to the
  // newest one (today's only real use), but accepts focusCandleIndex /
  // focusAlign so a future "open centered on the journal entry's
  // candle" feature is a caller change, not a rework of this effect.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const index = focusCandleIndex ?? candles.length - 1;
    const target = computeFocusScrollLeft(index, focusAlign, {
      candleW,
      candleGap,
      clientWidth: el.clientWidth,
    });
    el.scrollLeft = target;
  }, [focusCandleIndex, focusAlign]);

  function levelLine(price, label, color, dash) {
    if (typeof price !== "number") return null;
    const yy = y(price);
    return (
      <g key={label}>
        <line x1={0} x2={contentWidth - RIGHT_MARGIN + 8} y1={yy} y2={yy} stroke={color} strokeWidth="1" strokeDasharray={dash} />
        <text x={contentWidth - RIGHT_MARGIN + 12} y={yy + 4} fontSize="10" fill={color} fontFamily="IBM Plex Mono, monospace">
          {label}
        </text>
      </g>
    );
  }

  function emaPath(values, color, opacity = 1) {
    const offset = closes.length - values.length;
    const pts = values.map((v, idx) => `${xFor(idx + offset) + candleW / 2},${y(v)}`).join(" ");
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
    <div className="candlestick-scroll" ref={scrollRef}>
      <svg
        width={totalWidth}
        height="100%"
        viewBox={`0 0 ${totalWidth} ${CHART_H}`}
        preserveAspectRatio="none"
        style={{ width: `${totalWidth}px` }}
      >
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
          const bodyStroke = bullish ? "#1FA57C" : "#E14C4B";
          const x = xFor(i);
          const bodyTop = y(Math.max(c.open, c.close));
          const bodyBottom = y(Math.min(c.open, c.close));
          const isLast = i === candles.length - 1;
          return (
            <g key={c.time + i}>
              <line x1={x + candleW / 2} x2={x + candleW / 2} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1.25" />
              <rect
                x={x}
                y={bodyTop}
                width={candleW}
                height={Math.max(1, bodyBottom - bodyTop)}
                fill={color}
                stroke={isLast ? "#E8F3F1" : bodyStroke}
                strokeWidth={isLast ? 1.5 : 0.75}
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
              points={patternOverlay.map((p) => `${xFor(p.chartIndex) + candleW / 2},${y(p.price)}`).join(" ")}
            />
            {patternOverlay.map((p, i) => (
              <circle key={i} cx={xFor(p.chartIndex) + candleW / 2} cy={y(p.price)} r="4" fill="#8B5CF6" stroke="#E8F3F1" strokeWidth="1" />
            ))}
            {typeof pattern.neckline === "number" && (
              <line
                x1={xFor(patternOverlay[0].chartIndex)}
                x2={contentWidth - RIGHT_MARGIN + 8}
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
