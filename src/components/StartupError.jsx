// Rendered instead of <App /> when validatePairDomainIntegrity finds a
// gap. Deliberately blocking — the goal is to make a domain-integrity
// gap impossible to miss, not to let the application run in a partially
// broken state and fail later when a user happens to click the wrong
// pair.

export default function StartupError({ errors }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-mono)",
        padding: "48px 32px",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h1 style={{ color: "var(--risk-coral)", fontSize: 22, marginBottom: 8 }}>
          ✕ Startup failed
        </h1>
        <p style={{ color: "var(--text-muted)", marginBottom: 24 }}>
          PipDoctor's domain data is incomplete — one or more selectable currency pairs have no valid
          diagnostic profile. The application has not started, rather than starting in a state where some
          pairs would crash when selected.
        </p>

        <div
          style={{
            border: "1px solid var(--line)",
            borderRadius: 8,
            background: "var(--bg-panel)",
            padding: "16px 20px",
          }}
        >
          {errors.map((e, i) => (
            <div
              key={i}
              style={{
                paddingBottom: i < errors.length - 1 ? 14 : 0,
                marginBottom: i < errors.length - 1 ? 14 : 0,
                borderBottom: i < errors.length - 1 ? "1px solid var(--line)" : "none",
              }}
            >
              <div style={{ color: "var(--caution-amber)", fontSize: 13, marginBottom: 4 }}>
                {e.pairName} ({e.pairId}) — {e.issue}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: 12.5 }}>{e.detail}</div>
            </div>
          ))}
        </div>

        <p style={{ color: "var(--text-faint)", fontSize: 11.5, marginTop: 20 }}>
          Fix src/data/pairs.js so every entry in pairMeta has a complete, matching entry in the pairs
          dataset, then reload.
        </p>
      </div>
    </div>
  );
}
