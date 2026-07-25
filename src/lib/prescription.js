/**
 * Prescription v1
 *
 * Answers one question:
 *
 *   "What did PipDoctor actually recommend for this opportunity, and how
 *    much confidence should the trader place in that recommendation
 *    given elevated risk?"
 *
 * Per ADR-007, Prescription is PipDoctor's representation of a treatment
 * plan for a specific market opportunity: Recommendation answers whether
 * to act, Prescription (in its full, eventual form) answers how to act.
 *
 * Deliberate scope boundary for this increment (see ADR-007's Open
 * Questions, and this capability's own Phase 1/2 validation record):
 * Entry, Stop, and Target remain top-level Journal Entry fields, NOT
 * nested here. This module builds only the recommendation-related
 * fields. Moving Entry/Stop/Target under this object is a separately
 * scoped future increment, not an oversight — checkOutcome.js and
 * JournalPanel.jsx's existing reads of those top-level fields were
 * deliberately left untouched rather than migrated.
 *
 * `recommendation` is derived directly from `diagnosis.bias` and
 * `diagnosis.confidence` — the same two inputs deriveAction() already
 * branches on (diagnosticEngine.js) — never by parsing deriveAction's
 * returned sentence. String-matching that text would make this module
 * fragile against any future rewording and would create a second,
 * hidden source of truth for the same decision.
 *
 * `riskFlag` is a frozen, simplified boolean snapshot of the existing,
 * independently-computed `riskLevel` (ADR-003) — not a replacement for
 * it. `riskLevel` continues to serve live display; `riskFlag` serves
 * this frozen record. Per ADR-007, risk is a modifier here, never an
 * override: an elevated riskFlag never changes `recommendation` itself.
 *
 * `reasoning` reuses the same active-confluence labels already computed
 * for `activeConfluenceLabels` — a deliberate duplication for the same
 * reason `riskFlag` duplicates `riskLevel`: one copy serves live
 * display, the other is frozen alongside the rest of this snapshot.
 */

function deriveRecommendation(bias, confidence) {
  if (bias === "Neutral") return "DO_NOT_ENTER";
  if (confidence >= 70) return "ENTER";
  return "WAIT_FOR_CONFIRMATION";
}

const RX_CLASS = {
  ENTER: "rx-enter",
  WAIT_FOR_CONFIRMATION: "rx-wait",
  DO_NOT_ENTER: "rx-avoid",
};

/**
 * @param {object} diagnosis - the live diagnosis object from diagnose()
 *   (diagnosticEngine.js): { bias, confidence, action, riskLevel, active }.
 * @returns {object} an immutable-in-spirit Prescription v1 snapshot.
 */
export function buildPrescription(diagnosis) {
  const recommendation = deriveRecommendation(diagnosis.bias, diagnosis.confidence);

  return {
    recommendation,
    riskFlag: diagnosis.riskLevel === "High",
    reasoning: diagnosis.active.map((c) => c.label),
    displayText: diagnosis.action,
    color: RX_CLASS[recommendation],
  };
}
