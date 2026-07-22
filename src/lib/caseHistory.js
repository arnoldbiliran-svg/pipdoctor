/**
 * Case History v1
 *
 * Answers one question:
 *
 *   "How has this Opportunity Identity's story unfolded across the
 *    entries logged against it?"
 *
 * This is a read-time summary computed over Journal entries that already
 * share an exact Opportunity Identity — the matching itself is not this
 * module's job. Callers are expected to find those entries first via
 * findOpportunityMatches() (opportunityLookup.js), typically after
 * restricting to trusted history via getTrustedHistory() (journalTrust.js),
 * and pass the result in here.
 *
 * No new persistence is introduced. A Case is not stored anywhere; it is
 * derived, on demand, from the Journal, which remains the single source
 * of truth (ADR-002).
 *
 * Explicitly out of scope for v1 (see ADR-006 for the full reasoning):
 *
 *   - Comparing *different* Opportunity Identities — e.g. treating a bias
 *     flip as one continuing story. That is Opportunity Similarity's job,
 *     not this module's, and Similarity is not a dependency here.
 *   - The formal Case Lifecycle state machine (open / improving /
 *     deteriorating / resolved / archived) described in ROADMAP.md.
 *     `status` below is a lighter, unrelated v1 label — not an early
 *     version of that state machine.
 *   - Splitting a recurring Identity into separate sequential cases if it
 *     resolves and is logged again later. v1 treats every entry sharing
 *     an Identity as one continuous case, however far apart in time.
 */

// Confidence-point threshold below which a change between two consecutive
// observations is considered "stable" rather than improving/deteriorating.
// Roughly the value of one mid-weight confluence signal (see ADR-003) —
// a working default, not a validated statistical cutoff.
const TREND_THRESHOLD = 10;

/**
 * @param {Array<object>} matchedEntries - Journal entries already filtered
 *   to a single Opportunity Identity (e.g. via findOpportunityMatches()).
 * @param {string} opportunityId - the Identity these entries were matched
 *   against, carried through onto the returned object for convenience.
 * @returns {object|null} a Case History summary, or null if no entries
 *   were passed in (i.e. this Opportunity Identity has no history yet).
 */
export function buildCaseHistory(matchedEntries, opportunityId) {
  const events = [...(matchedEntries ?? [])].sort(
    (a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime()
  );

  if (events.length === 0) return null;

  const latest = events[events.length - 1];
  const previous = events.length > 1 ? events[events.length - 2] : null;

  // Status describes what PipDoctor currently knows about this Identity,
  // not a prediction about market behavior.
  const status =
    latest.outcome && latest.outcome !== "pending"
      ? "resolved"
      : events.length === 1
      ? "new"
      : "tracking";

  // Trend compares the two most recent observations only, so a recent
  // reversal isn't masked by averaging against older history.
  let trend = "insufficient-data";
  if (previous) {
    const delta = latest.confidence - previous.confidence;
    if (delta > TREND_THRESHOLD) trend = "improving";
    else if (delta < -TREND_THRESHOLD) trend = "deteriorating";
    else trend = "stable";
  }

  return {
    opportunityId,
    events,
    firstLoggedAt: events[0].loggedAt,
    lastLoggedAt: latest.loggedAt,
    status,
    trend,
  };
}
