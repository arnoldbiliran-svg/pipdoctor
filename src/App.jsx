import { useCallback, useEffect, useMemo, useState } from "react";
import { pairs as mockPairs, pairMeta } from "./data/pairs.js";
import { diagnose } from "./engine/diagnosticEngine.js";
import { useLiveMarketData } from "./hooks/useLiveMarketData.js";
import { useJournal } from "./hooks/useJournal.js";
import { fetchCandles, MarketDataError } from "./data/twelveDataClient.js";
import { resolveOutcome } from "./analysis/checkOutcome.js";
import { createOpportunityId } from "./lib/opportunityIdentity.js";
import { findOpportunityMatches } from "./lib/opportunityLookup.js";
import { buildCaseHistory } from "./lib/caseHistory.js";
import { buildPrescription } from "./lib/prescription.js";
import { getTrustedHistory } from "./analysis/journalTrust.js";

import Header from "./components/Header.jsx";
import NavTabs from "./components/NavTabs.jsx";
import VitalsPanel from "./components/VitalsPanel.jsx";
import ChartRead from "./components/ChartRead.jsx";
import ConfluencePanel from "./components/ConfluencePanel.jsx";
import DiagnosisReport from "./components/DiagnosisReport.jsx";
import PrescriptionPanel from "./components/PrescriptionPanel.jsx";
import Disclaimer from "./components/Disclaimer.jsx";
import StatusBanner from "./components/StatusBanner.jsx";
import JournalPanel from "./components/JournalPanel.jsx";
import BacktestPanel from "./components/BacktestPanel.jsx";

const EMPTY_DIAGNOSIS = { bias: "Neutral", confidence: 0, stars: 0, action: "", riskLevel: "Low", active: [] };

export default function App() {
  const [view, setView] = useState("diagnose");
  const [selectedId, setSelectedId] = useState(pairMeta[0].id);
  const { live, toggleLive, loading, error, liveData, fetchOne } = useLiveMarketData(pairMeta);
  const journal = useJournal();

  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState(null);

  const selectedMeta = pairMeta.find((p) => p.id === selectedId);

  useEffect(() => {
    if (live) fetchOne(selectedMeta);
  }, [live, selectedMeta, fetchOne]);

  const mockPair = mockPairs.find((p) => p.id === selectedId);
  // Live mode's data pipeline is now fully independent of Demo's authored
  // fixtures — `pair` is `undefined` whenever live data hasn't arrived
  // (or failed to), and stays that way. It never falls back to mockPair.
  // See this capability's own Phase 0 investigation for why the previous
  // `liveData[selectedId] ?? mockPair` fallback was a latent bug, not a
  // design to preserve: it only ever worked because pairMeta and
  // mockPairs happened to stay in lockstep, an assumption FX instrument
  // expansion broke.
  const pair = live ? liveData[selectedId] : mockPair;

  // Header/PulseMonitor render on every tab, regardless of whether a
  // diagnosis currently exists (e.g. Live mode still loading). A neutral,
  // well-formed default keeps them free of any null-awareness, the same
  // way the board below stays free of it by simply not rendering without
  // a real `pair` — the null-safety lives in exactly one place, not
  // scattered across components.
  const diagnosis = useMemo(() => (pair ? diagnose(pair) : EMPTY_DIAGNOSIS), [pair]);

  // FX instrument expansion (Live mode only) — pairMeta now lists more
  // pairs than the hand-authored `mockPairs` covers. Demo mode's selector
  // must only offer pairs that actually have mock data, or selecting an
  // unsupported one would hand `undefined` to every downstream component.
  // Live mode has real data for all of pairMeta, so it's shown in full.
  const selectablePairs = live
    ? pairMeta
    : pairMeta.filter((p) => mockPairs.some((mp) => mp.id === p.id));

  // Opportunity Identity is computed once per (pair, bias) and reused for
  // both display (Opportunity Lookup) and logging, rather than recomputed
  // separately in each place.
  const opportunityId = useMemo(
    () => (pair ? createOpportunityId({ pairId: pair.id, bias: diagnosis.bias }) : null),
    [pair, diagnosis.bias]
  );

  // Opportunity Lookup v1 — exact-match only. This is informational, not a
  // gate: it does not disable or alter logging, it only tells the trader
  // whether this exact Opportunity Identity has appeared in the Journal
  // before logging it again. Scoped to trusted (live) history — a Demo
  // practice log should not make a real setup look already-logged.
  const existingMatches = useMemo(
    () => (opportunityId ? findOpportunityMatches(getTrustedHistory(journal.entries), opportunityId) : []),
    [journal.entries, opportunityId]
  );

  // Case History v1 — a read-time summary over Opportunity Lookup's existing
  // matches. Adds no new dependency beyond Identity and the Journal; see
  // ADR-006 for the full validation record.
  const caseHistory = useMemo(
    () => (opportunityId ? buildCaseHistory(existingMatches, opportunityId) : null),
    [existingMatches, opportunityId]
  );

  const handleLog = () => {
    journal.addEntry({
      opportunityId,
      loggedAt: new Date().toISOString(),
      pairId: pair.id,
      pairName: pair.name,
      bias: diagnosis.bias,
      confidence: diagnosis.confidence,
      stars: diagnosis.stars,
      action: diagnosis.action,
      riskLevel: diagnosis.riskLevel,
      activeConfluenceLabels: diagnosis.active.map((c) => c.label),
      // Prescription v1 (ADR-007) — recommendation-related fields only.
      // Entry/Stop/Target intentionally stay top-level below, not nested
      // here; see src/lib/prescription.js's header comment for why.
      prescription: buildPrescription(diagnosis),
      entry: pair.entry,
      stop: pair.stop,
      target: pair.target,
      dataMode: live ? "live" : "demo",
      outcome: "pending",
      closedAt: null,
    });
  };

  const handleCheckPending = useCallback(async () => {
    const allPending = journal.entries.filter((e) => e.outcome === "pending");
    const liveOnly = allPending.filter((e) => e.dataMode === "live");
    const skippedDemo = allPending.length - liveOnly.length;

    if (liveOnly.length === 0) {
      setCheckMessage(
        skippedDemo > 0
          ? `${skippedDemo} pending demo-mode ${skippedDemo === 1 ? "entry" : "entries"} skipped — auto-check only works for live-logged setups.`
          : "No pending entries to check."
      );
      return;
    }

    setChecking(true);
    setCheckMessage(null);

    const byPair = {};
    liveOnly.forEach((e) => {
      (byPair[e.pairId] ??= []).push(e);
    });

    let resolvedCount = 0;
    let wins = 0;
    let losses = 0;
    const fetchErrors = [];

    for (const pairId of Object.keys(byPair)) {
      const meta = pairMeta.find((p) => p.id === pairId);
      if (!meta) continue;

      try {
        const candles = await fetchCandles(meta.symbol, "1h", 200);

        for (const entry of byPair[pairId]) {
          const result = resolveOutcome(entry, candles);

          if (result) {
            journal.updateEntry(entry.id, result);
            resolvedCount++;

            if (result.outcome === "win") wins++;
            if (result.outcome === "loss") losses++;
          }
        }
      } catch (err) {
        fetchErrors.push(
          `${meta.name}: ${
            err instanceof MarketDataError ? err.message : "fetch failed"
          }`
        );
      }
    }

    setChecking(false);

    const skippedNote =
      skippedDemo > 0
        ? ` (${skippedDemo} demo ${
            skippedDemo === 1 ? "entry" : "entries"
          } skipped)`
        : "";

    if (fetchErrors.length) {
      setCheckMessage(
        `Checked with errors — ${fetchErrors.join("; ")}${skippedNote}`
      );
    } else {
      setCheckMessage(
        `Checked ${liveOnly.length} pending ${
          liveOnly.length === 1 ? "entry" : "entries"
        } — ${resolvedCount} resolved (${wins} win, ${losses} loss)${skippedNote}.`
      );
    }
  }, [journal]);

  return (
    <div className="app-shell">
      <Header
        pairs={selectablePairs}
        selectedId={selectedId}
        onSelect={setSelectedId}
        confidence={diagnosis.confidence}
        bias={diagnosis.bias}
        live={live}
        onToggleLive={(next) => {
          // Same guard as selectablePairs above, for the reverse path:
          // switching back to Demo mode while a Live-only pair is
          // selected would otherwise leave `pair` undefined.
          if (!next && !mockPairs.some((mp) => mp.id === selectedId)) {
            setSelectedId(mockPairs[0].id);
          }
          toggleLive(next);
        }}
        onRefresh={() => fetchOne(selectedMeta, { force: true })}
        loading={loading}
      />

      <NavTabs active={view} onChange={setView} />

      {view === "diagnose" && (
        <>
          <StatusBanner live={live} loading={loading} error={error} pair={pair} />

          {pair && (
            <div className="board">
              <VitalsPanel pair={pair} confidence={diagnosis.confidence} />
              <ChartRead pair={pair} diagnosis={diagnosis} />
              <ConfluencePanel pair={pair} confidence={diagnosis.confidence} />

              <DiagnosisReport
                diagnosis={diagnosis}
                onLog={handleLog}
                onViewJournal={() => setView("journal")}
                caseHistory={caseHistory}
              />

              <PrescriptionPanel pair={pair} />
            </div>
          )}
        </>
      )}

      {view === "journal" && (
        <JournalPanel
          entries={journal.entries}
          stats={journal.stats}
          onUpdate={journal.updateEntry}
          onDelete={journal.deleteEntry}
          onCheckPending={handleCheckPending}
          checking={checking}
          checkMessage={checkMessage}
        />
      )}

      {view === "backtest" && <BacktestPanel />}

      <Disclaimer />
    </div>
  );
}
