/**
 * Opportunity Identity v1
 *
 * An Opportunity Identity answers one question:
 *
 *   "What opportunity is this?"
 *
 * It intentionally does NOT answer:
 *
 *   - Has this opportunity changed?
 *   - Is this the same setup?
 *   - Should this become a new case?
 *
 * Those responsibilities belong to future capabilities:
 *
 *   • Opportunity Signature
 *   • Similarity Engine
 *   • Case Lifecycle
 */

export function createOpportunityId({ pairId, bias }) {
  return `${String(pairId).toUpperCase()}:${String(bias).toUpperCase()}`;
}