// Rendered in place of the diagnose board when Demo mode is selected for
// a pair with no bundled demo profile. This is the explicit domain state
// the Phase 0 Domain Integrity Audit called for: a pair catalog entry
// with no demo profile is normal, not an error, and the application
// should say so plainly rather than attempt to diagnose data that
// doesn't exist.

export default function DemoUnavailablePanel({ pairName }) {
  return (
    <div className="panel">
      <h2 className="panel-title">Demo profile unavailable</h2>
      <p className="diagnosis-text">
        {pairName} is a supported trading pair, but PipDoctor doesn't include a bundled demo profile for
        it. Demo mode can only diagnose pairs with hand-authored sample data.
      </p>
      <p className="diagnosis-text" style={{ marginTop: 8, marginBottom: 0 }}>
        Switch to Live mode to diagnose {pairName} using real market data instead.
      </p>
    </div>
  );
}
