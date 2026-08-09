export default function ConfluencePanel({ pair, confidence }) {
  // ADR-010: split into two explicitly labeled groups rather than one
  // intermixed list distinguished only by a flag icon. `pair.confluences`
  // is unchanged — this is a pure rendering change, no new data source.
  const contributing = pair.confluences.filter((c) => c.active);
  const notPresent = pair.confluences.filter((c) => !c.active);

  return (
    <section className="panel panel-confluence">
      <h2 className="panel-title">Confluence panel</h2>

      <h3 className="confluence-group-title">Contributing Signals</h3>
      {contributing.length === 0 ? (
        <p className="confluence-empty">No signals are currently contributing.</p>
      ) : (
        contributing.map((c) => (
          <div className="confluence-item" key={c.key}>
            <span className="confluence-label">
              <span className="flag on">✓</span>
              {c.label}
            </span>
            <span className="confluence-points">+{c.points}</span>
          </div>
        ))
      )}

      <h3 className="confluence-group-title confluence-group-title-secondary">
        Signals Evaluated but Not Present
      </h3>
      {notPresent.length === 0 ? (
        <p className="confluence-empty">Every tracked signal is currently contributing.</p>
      ) : (
        notPresent.map((c) => (
          <div className="confluence-item confluence-item-inactive" key={c.key}>
            <span className="confluence-label">
              <span className="flag off">–</span>
              {c.label}
            </span>
          </div>
        ))
      )}

      <div className="confluence-total">
        <span className="vital-label">Total confidence</span>
        <span className="score mono">{confidence}/100</span>
      </div>
    </section>
  );
}
