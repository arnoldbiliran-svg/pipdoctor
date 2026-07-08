// Thin wrapper around the Twelve Data REST API. No SDK needed — it's
// just fetch(). Requires VITE_TWELVE_DATA_API_KEY in a .env file
// (see .env.example). Runs directly from the browser since Twelve
// Data's free tier permits client-side requests.

const BASE_URL = "https://api.twelvedata.com";

export class MarketDataError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "MarketDataError";
    this.code = code;
  }
}

function getApiKey() {
  const key = import.meta.env.VITE_TWELVE_DATA_API_KEY;
  if (!key) {
    throw new MarketDataError(
      "No API key found. Add VITE_TWELVE_DATA_API_KEY to a .env file at the project root, then restart `npm run dev`.",
      "NO_API_KEY"
    );
  }
  return key;
}

// symbol example: "EUR/USD". interval example: "1h", "4h", "1day".
export async function fetchCandles(symbol, interval = "1h", outputSize = 200) {
  const apiKey = getApiKey();
  // timezone=UTC is explicit and deliberate: without it, Twelve Data
  // defaults to America/New_York exchange time, which would silently
  // mismatch against the true-UTC timestamps used elsewhere in the app
  // (e.g. journal entry loggedAt) by several hours. See
  // src/analysis/checkOutcome.js for where that mismatch actually bites.
  const url = `${BASE_URL}/time_series?symbol=${encodeURIComponent(
    symbol
  )}&interval=${interval}&outputsize=${outputSize}&timezone=UTC&apikey=${apiKey}`;

  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new MarketDataError("Network request to Twelve Data failed. Check your internet connection.", "NETWORK");
  }

  const json = await response.json();

  if (json.status === "error" || json.code >= 400) {
    // Twelve Data returns { status: "error", message: "..." } on failure,
    // including invalid API key and rate-limit-exceeded cases.
    throw new MarketDataError(json.message || "Twelve Data returned an error.", json.code || "API_ERROR");
  }

  if (!json.values || json.values.length === 0) {
    throw new MarketDataError(`No candle data returned for ${symbol}.`, "EMPTY");
  }

  // Twelve Data returns newest-first; flip to chronological order so
  // charts and indicators read left-to-right, oldest-to-newest.
  const candles = json.values
    .map((v) => ({
      time: v.datetime,
      open: Number(v.open),
      high: Number(v.high),
      low: Number(v.low),
      close: Number(v.close),
      volume: v.volume != null ? Number(v.volume) : null,
    }))
    .reverse();

  return candles;
}
