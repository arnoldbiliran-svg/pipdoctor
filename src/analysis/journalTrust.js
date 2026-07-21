/**
 * Trusted History
 *
 * Answers: "Which Journal entries represent trustworthy trading history?"
 *
 * A durable, storage-independent concept. Today, "trusted" means
 * dataMode === "live" — entries backed by real market data. If PipDoctor
 * later has other reasons an entry might be untrustworthy (a verified-fill
 * requirement once broker integration exists, entries flagged as
 * corrected/erroneous), this function's contract does not change — only
 * its internal definition of "trusted" would.
 *
 * Consumers of Journal history that need to be correct — Opportunity
 * Lookup, Outcome Records, and future Analytics or Case Engine work —
 * should depend on this concept rather than checking dataMode themselves.
 * Two existing consumers (outcome statistics and Opportunity Lookup)
 * independently omitted this check before this function existed — direct
 * evidence that leaving it to each consumer to remember was a real risk,
 * not a hypothetical one.
 *
 * Documented as a derived rule of Journal Entry in DOMAIN_MODEL.md, not as
 * its own Core Domain Concept — Trusted History has no independent
 * identity or representation; it is simply the subset of Journal Entries
 * currently considered trustworthy.
 *
 * ---
 *
 * On placement: this lives in src/analysis for now, alongside
 * outcomeRecord.js. It is not truly an analysis function in the same
 * sense as checkOutcome.js or backtest.js — those compute something by
 * checking against external market data. This function does not analyze
 * anything; it classifies existing Journal entries by a property they
 * already carry, which makes it a closer relative of
 * src/lib/opportunityLookup.js's findOpportunityMatches than of anything
 * else in this directory.
 *
 * The long-term home is likely a dedicated module for pure
 * classifiers/filters over the Journal Entry schema, mirroring how
 * src/lib holds the equivalent for the Opportunity schema. One function
 * is not evidence of a family, so that module does not exist yet. Trigger
 * condition for creating it: the moment a second pure classifier/filter
 * over the Journal Entry schema is validated, move both together.
 */

export function getTrustedHistory(entries) {
  return (entries ?? []).filter((e) => e?.dataMode === "live");
}
