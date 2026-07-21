/**
 * Opportunity Lookup v1
 *
 * Answers one question:
 * "Has this Opportunity Identity already been logged in the Journal?"
 *
 * This module intentionally does NOT compare, score, or classify. It
 * performs exact matching only, against Opportunity Identity values
 * already produced by opportunityIdentity.js.
 *
 * Explicitly out of scope for v1 (Engineering Session #10):
 *   - Opportunity Similarity (graded or fuzzy matching)
 *   - Case matching
 *   - Opportunity evolution over time
 *
 * If a future requirement needs anything beyond exact matching, that
 * requirement — not this module — is where Opportunity Similarity would
 * finally earn a validated first consumer.
 */

export function findOpportunityMatches(entries, opportunityId) {
  const id = String(opportunityId ?? "").trim().toUpperCase();
  if (!id) return [];
  return (entries ?? []).filter((entry) => entry?.opportunityId === id);
}

export function hasLoggedOpportunity(entries, opportunityId) {
  return findOpportunityMatches(entries, opportunityId).length > 0;
}
