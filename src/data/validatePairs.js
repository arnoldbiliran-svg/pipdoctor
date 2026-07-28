// Startup Domain Validation
//
// Corrected after the Phase 0 Domain Integrity Audit (see CHANGELOG.md):
// the original version of this validator required every pairMeta entry
// to have a matching demo profile. That was the wrong invariant — under
// the corrected domain model, pairMeta is the full Pair Catalog and
// demoPairs is a deliberately partial Demo Diagnostic Dataset. A catalog
// entry with no demo profile is normal and is NOT checked as an error
// here; App.jsx handles it explicitly at render time instead (see
// DemoUnavailablePanel).
//
// What this validator actually guards against:
//   1. A demoPairs entry whose id doesn't exist in pairMeta at all — an
//      orphaned profile (typo, or leftover data for a removed pair).
//   2. A demoPairs entry that exists but is missing required fields —
//      if a demo profile exists, it should be usable, not partial.
//
// Required fields are grounded in what diagnosticEngine.js and the UI
// components actually read unconditionally — see the field list below.
// Fields already guarded elsewhere in the app (pair.candles,
// pair.chartPattern, pair.newsRiskLabel, pair.newsRiskNextEvent) are
// intentionally not required here.

const REQUIRED_FIELDS = [
  "id",
  "name",
  "price",
  "trend",
  "momentum",
  "newsRisk",
  "distanceToKeyLevelPips",
  "supportPrice",
  "resistancePrice",
  "fib618",
  "closes",
  "entry",
  "stop",
  "target",
  "confluences",
];

const REQUIRED_CONFLUENCE_FIELDS = ["key", "label", "points", "active"];

export function validatePairDomainIntegrity(pairMeta, demoPairs) {
  const errors = [];
  const catalogIds = new Set(pairMeta.map((m) => m.id));

  for (const pair of demoPairs) {
    if (!catalogIds.has(pair.id)) {
      errors.push({
        pairId: pair.id,
        pairName: pair.name ?? pair.id,
        issue: "orphaned demo profile",
        detail: `A demo profile exists for "${pair.id}", but no matching entry exists in pairMeta (the Pair Catalog). This is either a typo, or leftover data for a pair that was removed from the catalog.`,
      });
    }

    const missingFields = REQUIRED_FIELDS.filter((field) => pair[field] === undefined);
    if (missingFields.length > 0) {
      errors.push({
        pairId: pair.id,
        pairName: pair.name ?? pair.id,
        issue: "incomplete demo profile",
        detail: `${pair.name ?? pair.id} has a demo profile, but it is missing required field(s): ${missingFields.join(", ")}.`,
      });
    }

    if (Array.isArray(pair.confluences)) {
      if (pair.confluences.length === 0) {
        errors.push({
          pairId: pair.id,
          pairName: pair.name ?? pair.id,
          issue: "empty confluence set",
          detail: `${pair.name ?? pair.id} has a confluences array, but it is empty — diagnosis would report zero evidence for every read.`,
        });
      } else {
        pair.confluences.forEach((c, i) => {
          const missing = REQUIRED_CONFLUENCE_FIELDS.filter((f) => c?.[f] === undefined);
          if (missing.length > 0) {
            errors.push({
              pairId: pair.id,
              pairName: pair.name ?? pair.id,
              issue: "incomplete confluence definition",
              detail: `${pair.name ?? pair.id}'s confluence #${i + 1} is missing: ${missing.join(", ")}.`,
            });
          }
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
