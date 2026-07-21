/**
 * Opportunity Similarity v1
 *
 * Answers one question:
 * "How similar are these two opportunities?"
 *
 * Opportunity Similarity is the first consumer of Opportunity Signature.
 * It compares two signature snapshots — bias and evidence — and produces
 * a deterministic similarity assessment.
 *
 * This module intentionally does NOT know about:
 *   - which pair/instrument a signature came from (Opportunity Signature
 *     carries no pair identity, so this is a comparison of diagnostic
 *     pattern only, not of specific opportunities)
 *   - persistence, journals, or React
 *   - Case, Case Lifecycle, or Opportunity Lookup
 *
 * Associating a similarity result back to specific Opportunities (via
 * Opportunity Identity) is the responsibility of a future consumer.
 *
 * Inputs are defensively normalized rather than trusted blindly, so that
 * a caller passing a pre-canonicalization Signature (or a plain object
 * shaped like one) still produces a correct, deterministic result.
 */

export function createOpportunitySimilarity(signatureA, signatureB) {
  const biasA = normalizeBias(signatureA?.bias);
  const biasB = normalizeBias(signatureB?.bias);
  const evidenceA = normalizeEvidence(signatureA?.evidence);
  const evidenceB = normalizeEvidence(signatureB?.evidence);

  // Two signatures with no bias at all are not considered a meaningful
  // match — an empty bias means there is nothing to compare, not that
  // the (absent) directions agree.
  const biasMatch = biasA !== "" && biasA === biasB;

  const sharedEvidence = evidenceA.filter((key) => evidenceB.includes(key));
  const unionSize = new Set([...evidenceA, ...evidenceB]).size;
  const score = unionSize === 0 ? 0 : round2(sharedEvidence.length / unionSize);

  const level = deriveLevel(biasMatch, score);

  return Object.freeze({
    biasMatch,
    score,
    sharedEvidence: Object.freeze(sharedEvidence),
    level,
  });
}

function normalizeBias(bias) {
  return String(bias ?? "").trim().toUpperCase();
}

function normalizeEvidence(evidence) {
  return [...new Set((evidence ?? []).filter(Boolean))].sort();
}

function deriveLevel(biasMatch, score) {
  if (!biasMatch) return "NONE";
  if (score === 1) return "IDENTICAL";
  if (score >= 0.5) return "STRONG";
  if (score > 0) return "MODERATE";
  return "WEAK";
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
