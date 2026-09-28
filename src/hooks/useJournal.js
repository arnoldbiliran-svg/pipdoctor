import { useCallback, useEffect, useState } from "react";
import { computeOutcomeRecord } from "../analysis/outcomeRecord.js";
import { getTrustedHistory } from "../analysis/journalTrust.js";
import { withPostCandles } from "../lib/chartSnapshot.js";

const STORAGE_KEY = "pipdoctor_journal_v1";

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // storage full or unavailable — journal just won't persist this session
  }
}

export function useJournal() {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    setEntries(load());
  }, []);

  const addEntry = useCallback((entry) => {
    setEntries((prev) => {
      const next = [{ ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }, ...prev];
      save(next);
      return next;
    });
  }, []);

  // ADR-011: replaces the previous generic updateEntry(id, patch). The two
  // real call sites (App.jsx's handleCheckPending, JournalPanel.jsx's
  // outcome buttons) only ever passed {outcome, closePrice, closedAt} — this
  // signature makes that the only thing callable, rather than relying on
  // every future caller remembering not to touch anything else. Diagnosis-
  // time fields and evidenceSnapshot are not reachable through this
  // function; there is no other mutation path for an entry after creation.
  //
  // ADR-012 extends this by exactly one optional field, postCandles — still
  // narrow, not a generic patch: postCandles is the only chartSnapshot field
  // reachable here, and only via withPostCandles(), which itself has no
  // parameter through which preCandles/patternPoints could be replaced. An
  // entry with no chartSnapshot (pre-ADR-012) is left exactly as it is —
  // postCandles is never fabricated onto it.
  const recordOutcome = useCallback((id, { outcome, closePrice, closedAt, postCandles }) => {
    setEntries((prev) => {
      const next = prev.map((e) => {
        if (e.id !== id) return e;
        const updated = { ...e, outcome, closedAt, closePrice: closePrice ?? e.closePrice };
        if (postCandles !== undefined && e.chartSnapshot) {
          updated.chartSnapshot = withPostCandles(e.chartSnapshot, postCandles);
        }
        return updated;
      });
      save(next);
      return next;
    });
  }, []);

  const deleteEntry = useCallback((id) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      save(next);
      return next;
    });
  }, []);

  const { decisive, wins, losses, winRate } = computeOutcomeRecord(getTrustedHistory(entries));

  return {
    entries,
    addEntry,
    recordOutcome,
    deleteEntry,
    stats: { total: entries.length, closed: decisive.length, wins, losses, winRate },
  };
}
