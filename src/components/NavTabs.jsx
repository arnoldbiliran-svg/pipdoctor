const TABS = [
  { id: "diagnose", label: "Diagnose" },
  { id: "journal", label: "Journal" },
  { id: "backtest", label: "Backtest" },
];

export default function NavTabs({ active, onChange }) {
  return (
    <nav className="nav-tabs">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`nav-tab ${active === t.id ? "is-active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
