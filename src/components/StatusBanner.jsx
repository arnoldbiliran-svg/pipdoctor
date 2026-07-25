export default function StatusBanner({ live, loading, error, pair }) {
  if (!live) return null;

  if (error) {
    return (
      <div className="status-banner status-error">
        Live data error: {error}
      </div>
    );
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
