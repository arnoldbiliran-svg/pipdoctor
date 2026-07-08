import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCandles, MarketDataError } from "../data/twelveDataClient.js";
import { buildLivePair } from "../analysis/buildLivePair.js";

const CACHE_TTL_MS = 60_000; // don't refetch the same pair within 60s — respects free-tier rate limits

// pairMeta: [{ id, name, symbol }]  where `symbol` is the Twelve Data
// format, e.g. "EUR/USD".
export function useLiveMarketData(pairMeta) {
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [liveData, setLiveData] = useState({}); // { [id]: pairObject }
  const cacheTimestamps = useRef({});

  const fetchOne = useCallback(async (meta, { force = false } = {}) => {
    const cachedAt = cacheTimestamps.current[meta.id];
    if (!force && cachedAt && Date.now() - cachedAt < CACHE_TTL_MS) {
      return; // still fresh, skip the network call
    }

    setLoading(true);
    setError(null);
    try {
      const candles = await fetchCandles(meta.symbol, "1h", 200);
      const pair = buildLivePair(meta.id, meta.name, candles);
      setLiveData((prev) => ({ ...prev, [meta.id]: pair }));
      cacheTimestamps.current[meta.id] = Date.now();
    } catch (err) {
      const message = err instanceof MarketDataError ? err.message : "Couldn't load live data.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleLive = useCallback(
    (next) => {
      setLive(next);
      setError(null);
    },
    []
  );

  return { live, toggleLive, loading, error, liveData, fetchOne };
}
