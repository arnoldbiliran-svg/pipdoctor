export default function ConfluencePanel({ pair, confidence }) {
  return (
    <section className="panel panel-confluence">
      <h2 className="panel-title">Confluence panel</h2>

      {pair.confluences.map((c) => (
        <div className="confluence-item" key={c.key}>
          <span className="confluence-label">
            <span className={`flag ${c.active ? "on" : "off"}`}>{c.active ? "✓" : "–"}</span>
            {c.label}
          </span>
          <span className="confluence-points">+{c.points}</span>
        </div>
      ))}

      <div className="confluence-total">
        <span className="vital-label">Total confidence</span>
        <span className="score mono">{confidence}/100</span>
      </div>
    </section>
  );
}
