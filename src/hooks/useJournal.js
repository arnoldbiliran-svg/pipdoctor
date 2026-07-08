import { useCallback, useEffect, useState } from "react";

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

  const updateEntry = useCallback((id, patch) => {
    setEntries((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...patch } : e));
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

  const closedEntries = entries.filter((e) => e.outcome === "win" || e.outcome === "loss");
  const wins = closedEntries.filter((e) => e.outcome === "win").length;
  const losses = closedEntries.filter((e) => e.outcome === "loss").length;
  const winRate = closedEntries.length ? Math.round((wins / closedEntries.length) * 100) : null;

  return {
    entries,
    addEntry,
    updateEntry,
    deleteEntry,
    stats: { total: entries.length, closed: closedEntries.length, wins, losses, winRate },
  };
}
