// Thin wrapper around the Twelve Data REST API. No SDK needed — it's
// just fetch(). Requires VITE_TWELVE_DATA_API_KEY in a .env file
// (see .env.example). Runs directly from the browser since Twelve
// Data's free tier permits client-side requests.

import { createRateLimiter } from "./rateLimiter.js";

const BASE_URL = "https://api.twelvedata.com";

// Twelve Data's policy for the currently configured plan: 8 API credits
// per rolling 60-second window (free tier). Batching multiple symbols
// into one HTTP request does not reduce this — Twelve Data's own docs
// are explicit that each symbol in a batched request still consumes one
// credit, so the constraint is genuinely per-credit, not per-request.
//
// This is Market Data Management Phase 1 (see CHANGELOG.md): the policy
// lives here, isolated behind this client, specifically so consumers
// (the Journal's pending-entry check, and anything future) never need
// to know or hard-code Twelve Data's numbers themselves. If the plan is
// upgraded, or a different provider is used, only this object changes.
const RATE_LIMIT_POLICY = {
  requestsPerWindow: 8,
  windowMs: 60_000,
};

const limiter = createRateLimiter(RATE_LIMIT_POLICY);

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
// Automatically paced against RATE_LIMIT_POLICY — callers do not need to
// throttle their own calls or know Twelve Data's specific limit.
export function fetchCandles(symbol, interval = "1h", outputSize = 200) {
  return limiter.schedule(() => fetchCandlesNow(symbol, interval, outputSize));
}

async function fetchCandlesNow(symbol, interval, outputSize) {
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
