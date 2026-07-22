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
  const pair = live ? liveData[selectedId] ?? mockPair : mockPair;
  const diagnosis = useMemo(() => diagnose(pair), [pair]);

  // Opportunity Identity is computed once per (pair, bias) and reused for
  // both display (Opportunity Lookup) and logging, rather than recomputed
  // separately in each place.
  const opportunityId = useMemo(
    () => createOpportunityId({ pairId: pair.id, bias: diagnosis.bias }),
    [pair.id, diagnosis.bias]
  );

  // Opportunity Lookup v1 — exact-match only. This is informational, not a
  // gate: it does not disable or alter logging, it only tells the trader
  // whether this exact Opportunity Identity has appeared in the Journal
  // before logging it again. Scoped to trusted (live) history — a Demo
  // practice log should not make a real setup look already-logged.
  const existingMatches = useMemo(
    () => findOpportunityMatches(getTrustedHistory(journal.entries), opportunityId),
    [journal.entries, opportunityId]
  );

  // Case History v1 — a read-time summary over Opportunity Lookup's existing
  // matches. Adds no new dependency beyond Identity and the Journal; see
  // ADR-006 for the full validation record.
  const caseHistory = useMemo(
    () => buildCaseHistory(existingMatches, opportunityId),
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
        pairs={pairMeta}
        selectedId={selectedId}
        onSelect={setSelectedId}
        confidence={diagnosis.confidence}
        bias={diagnosis.bias}
        live={live}
        onToggleLive={toggleLive}
        onRefresh={() => fetchOne(selectedMeta, { force: true })}
        loading={loading}
      />

      <NavTabs active={view} onChange={setView} />

      {view === "diagnose" && (
        <>
          <StatusBanner
            live={live}
            loading={loading}
            error={error}
            usingFallback={live && !liveData[selectedId]}
            pair={pair}
          />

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
