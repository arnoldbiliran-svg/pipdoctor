// Maintenance extraction — not a domain capability. See CHANGELOG.md
// ("Maintenance — Outcome Record Consolidation").
//
// src/hooks/useJournal.js and src/analysis/backtest.js each independently
// computed the same rule: which outcome-tagged records count as decisive
// (win or loss), and what win rate results from them. This module is now
// the single implementation of that rule. Both callers adapt its result
// to their own existing field names — this file does not introduce any
// new externally-visible behavior.

export function computeOutcomeRecord(records) {
  const list = records ?? [];
  const decisive = list.filter((r) => r?.outcome === "win" || r?.outcome === "loss");
  const wins = decisive.filter((r) => r.outcome === "win").length;
  const losses = decisive.filter((r) => r.outcome === "loss").length;
  const winRate = decisive.length ? Math.round((wins / decisive.length) * 100) : null;

  return { decisive, wins, losses, winRate };
}
