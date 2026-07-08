export default function StatusBanner({ live, loading, error, usingFallback, pair }) {
  if (!live) return null;

  if (error) {
    return (
      <div className="status-banner status-error">
        Live data error: {error} Showing demo data for this pair instead.
      </div>
    );
  }

  if (loading && usingFallback) {
    return <div className="status-banner status-loading">Loading live candles…</div>;
  }

  if (usingFallback) {
    return <div className="status-banner status-loading">No live data loaded yet for this pair.</div>;
  }

  return (
    <div className="status-banner status-ok">
      Live — 1h candles from Twelve Data, last updated {pair?.lastUpdated ?? "just now"}.
      {loading ? " Refreshing…" : ""}
    </div>
  );
}
