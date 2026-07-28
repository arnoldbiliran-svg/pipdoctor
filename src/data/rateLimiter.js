// Generic, provider-agnostic request scheduler.
//
// Enforces "at most N calls within a sliding time window." Knows nothing
// about Twelve Data, candles, credits, or the Journal — only how to pace
// async function calls against a policy the caller supplies. Provider
// policy (which numbers to use) is configured by the caller, not
// hard-coded here — see src/data/twelveDataClient.js for where Twelve
// Data's specific limit is defined.
//
// Uses a sliding window rather than a fixed delay between calls, so it
// can burst up to the full allowed rate immediately rather than pacing
// every call at a conservative fixed gap that under-uses the plan.

export function createRateLimiter({ requestsPerWindow, windowMs }) {
  const callTimestamps = [];
  let chain = Promise.resolve();

  function waitForSlot() {
    return new Promise((resolve) => {
      function attempt() {
        const now = Date.now();
        while (callTimestamps.length && now - callTimestamps[0] >= windowMs) {
          callTimestamps.shift();
        }
        if (callTimestamps.length < requestsPerWindow) {
          callTimestamps.push(now);
          resolve();
          return;
        }
        // Small safety margin beyond the exact window boundary, since
        // clock granularity and network jitter can otherwise cause a
        // request to land a few milliseconds inside the provider's own
        // window and still get rejected.
        const waitMs = windowMs - (now - callTimestamps[0]) + 50;
        setTimeout(attempt, waitMs);
      }
      attempt();
    });
  }

  // Calls are chained so slots are claimed in the order requested, not
  // raced against each other — otherwise concurrent callers could both
  // see "a slot is free" at once and both claim it.
  function schedule(fn) {
    const result = chain.then(() => waitForSlot()).then(fn);
    // Keep the chain alive even if fn() rejects, so one failed call
    // doesn't block everything scheduled after it.
    chain = result.then(
      () => {},
      () => {}
    );
    return result;
  }

  return { schedule };
}
