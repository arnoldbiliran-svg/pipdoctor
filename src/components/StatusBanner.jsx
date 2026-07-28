// Live Mode is fully independent of the demo dataset (see the Phase 0
// Domain Integrity Audit in CHANGELOG.md) — it no longer falls back to
// demo data while loading or on error, so this banner no longer needs
// to describe a fallback that doesn't happen anymore. `pair` being null
// here means exactly one thing in Live mode: live data for the selected
// pair hasn't resolved yet (still loading, or the fetch failed and
// `error` will be set instead).

export default function StatusBanner({ live, loading, error, pair }) {
  if (!live) return null;

  if (error) {
    return <div className="status-banner status-error">Live data error: {error}</div>;
  }

  if (!pair) {
    return <div className="status-banner status-loading">Loading live candles…</div>;
  }

  return (
    <div className="status-banner status-ok">
      Live — 1h candles from Twelve Data, last updated {pair?.lastUpdated ?? "just now"}.
      {loading ? " Refreshing…" : ""}
    </div>
  );
}
