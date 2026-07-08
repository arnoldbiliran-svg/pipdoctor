import { macroEvents, getNfpDates } from "../data/macroEvents.js";

const HIGH_WINDOW_MS = 3 * 3600_000; // within 3h either side of the event = High
const MEDIUM_WINDOW_MS = 24 * 3600_000; // within 24h either side = Medium

function currencyLegsFor(id) {
  // "EURUSD" -> ["EUR", "USD"], "USDJPY" -> ["USD", "JPY"], etc.
  return [id.slice(0, 3), id.slice(3, 6)];
}

function eventTimeOf(e) {
  return new Date(`${e.date}T${String(e.hour).padStart(2, "0")}:00:00Z`);
}

// Returns { level: 'Low'|'Medium'|'High', label: string|null, nextEvent: {label, date}|null }
// based on how close `now` is to any known high-impact event affecting
// either currency in the pair.
export function getNewsRisk(id, now = new Date()) {
  const legs = currencyLegsFor(id);
  const year = now.getUTCFullYear();

  const relevant = [
    ...macroEvents,
    ...getNfpDates(year),
    ...getNfpDates(year + 1),
  ].filter((e) => legs.includes(e.currency));

  let level = "Low";
  let matchedLabel = null;
  let soonest = null;

  for (const e of relevant) {
    const eventTime = eventTimeOf(e);
    const diff = eventTime.getTime() - now.getTime();
    const absDiff = Math.abs(diff);

    if (absDiff <= HIGH_WINDOW_MS) {
      level = "High";
      matchedLabel = e.label;
      break; // can't get worse than High, stop early
    }
    if (absDiff <= MEDIUM_WINDOW_MS && level !== "High") {
      level = "Medium";
      matchedLabel = matchedLabel || e.label;
    }

    if (diff > 0 && (!soonest || eventTime < soonest.time)) {
      soonest = { time: eventTime, label: e.label };
    }
  }

  return {
    level,
    label: matchedLabel,
    nextEvent: soonest ? { label: soonest.label, date: soonest.time.toISOString() } : null,
  };
}
