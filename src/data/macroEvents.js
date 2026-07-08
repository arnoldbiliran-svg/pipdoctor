// A real, hand-verified calendar of the highest-impact scheduled forex
// events for 2026 — central bank rate decisions and US Non-Farm
// Payrolls. Unlike most "free" economic calendars, this needs no API
// key and can't rate-limit or go down, because these dates are public
// knowledge published months in advance by the central banks
// themselves. Times are pre-converted to UTC (accounting for each
// region's DST transitions) so the app doesn't need timezone logic.
//
// Sources (verified July 2026): federalreserve.gov, ecb.europa.eu,
// bankofengland.co.uk, boj.or.jp. ECB's January 2026 date is less
// certain than the rest (single secondary source) — flagged below.
//
// Limitations, stated plainly: this covers scheduled central bank
// decisions and NFP only. It does NOT cover CPI/GDP/PMI releases
// (dates vary and aren't fixed far in advance), unscheduled central
// bank speeches, or surprise geopolitical events — any of which can
// move forex just as much. This needs manual updates for 2027.

export const macroEvents = [
  // --- Federal Reserve (USD) — FOMC decisions, 2:00pm ET ---
  { date: "2026-01-28", hour: 19, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-03-18", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-04-29", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-06-17", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-07-29", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-09-16", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-10-28", hour: 18, currency: "USD", label: "FOMC Rate Decision" },
  { date: "2026-12-09", hour: 19, currency: "USD", label: "FOMC Rate Decision" },

  // --- European Central Bank (EUR) — Governing Council decisions, 14:15 CET/CEST ---
  { date: "2026-01-25", hour: 13, currency: "EUR", label: "ECB Rate Decision" }, // lower-confidence date
  { date: "2026-03-19", hour: 13, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-04-30", hour: 12, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-06-11", hour: 12, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-07-23", hour: 12, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-09-10", hour: 12, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-10-29", hour: 13, currency: "EUR", label: "ECB Rate Decision" },
  { date: "2026-12-17", hour: 13, currency: "EUR", label: "ECB Rate Decision" },

  // --- Bank of England (GBP) — MPC decisions, 12:00 noon UK time ---
  { date: "2026-02-05", hour: 12, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-03-19", hour: 12, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-04-30", hour: 11, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-06-18", hour: 11, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-07-30", hour: 11, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-09-17", hour: 11, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-11-05", hour: 12, currency: "GBP", label: "BOE Rate Decision" },
  { date: "2026-12-17", hour: 12, currency: "GBP", label: "BOE Rate Decision" },

  // --- Bank of Japan (JPY) — policy decisions, afternoon JST (~14:00 JST approx.) ---
  { date: "2026-01-23", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-03-19", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-04-28", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-06-16", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-07-31", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-09-18", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-10-30", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
  { date: "2026-12-18", hour: 5, currency: "JPY", label: "BOJ Policy Decision" },
];

// NFP is always the first Friday of the month, 8:30am ET — computed
// rather than hardcoded since the rule never changes.
export function getNfpDates(year) {
  const dates = [];
  for (let month = 0; month < 12; month++) {
    const d = new Date(Date.UTC(year, month, 1));
    while (d.getUTCDay() !== 5) d.setUTCDate(d.getUTCDate() + 1);
    const isDst = month >= 2 && month <= 10; // rough US DST window, good enough for a risk window
    dates.push({
      date: d.toISOString().slice(0, 10),
      hour: isDst ? 12 : 13, // 8:30am ET -> 12:30 UTC (EDT) or 13:30 UTC (EST); hour-level granularity is enough here
      currency: "USD",
      label: "Non-Farm Payrolls (NFP)",
    });
  }
  return dates;
}
