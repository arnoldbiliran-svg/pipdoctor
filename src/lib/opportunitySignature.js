/**
 * Opportunity Signature v1
 *
 * Answers one question:
 * "What does this opportunity currently look like?"
 *
 * This module is intentionally pure.
 * It has no knowledge of React, journals, persistence,
 * cases, or similarity scoring.
 *
 * Bias is canonicalized to uppercase (matching Opportunity Identity's
 * canonical PAIR:BIAS format) so that any consumer comparing signatures —
 * starting with Opportunity Similarity — can rely on bias being directly
 * comparable without re-normalizing it. This was validated and corrected
 * during Engineering Session #09.
 */

export function createOpportunitySignature({
  bias,
  activeConfluences = [],
}) {
  const canonicalBias = String(bias ?? "").trim().toUpperCase();

  const evidence = [...new Set(
    activeConfluences
      .map((c) => c?.key)
      .filter(Boolean)
  )].sort();

  return Object.freeze({
    bias: canonicalBias,
    evidence: Object.freeze(evidence),
  });
}
