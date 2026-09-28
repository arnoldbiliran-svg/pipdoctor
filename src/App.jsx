import { useCallback, useEffect, useMemo, useState } from "react";
import { pairMeta, findDemoPair } from "./data/pairs.js";
import { diagnose } from "./engine/diagnosticEngine.js";
import { useLiveMarketData } from "./hooks/useLiveMarketData.js";
import { useJournal } from "./hooks/useJournal.js";
import { fetchCandles, MarketDataError } from "./data/twelveDataClient.js";
import { resolveOutcome } from "./analysis/checkOutcome.js";
import { createOpportunityId } from "./lib/opportunityIdentity.js";
import { findOpportunityMatches } from "./lib/opportunityLookup.js";
import { getTrustedHistory } from "./analysis/journalTrust.js";
import { buildEvidenceSnapshot } from "./lib/evidenceSnapshot.js";
import { buildChartSnapshot, selectPostCandles } from "./lib/chartSnapshot.js";

import Header from "./components/Header.jsx";
import NavTabs from "./components/NavTabs.jsx";
import VitalsPanel from "./components/VitalsPanel.jsx";
import ChartRead from "./components/ChartRead.jsx";
import ConfluencePanel from "./components/ConfluencePanel.jsx";
import DiagnosisReport from "./components/DiagnosisReport.jsx";
import PrescriptionPanel from "./components/PrescriptionPanel.jsx";
import Disclaimer from "./components/Disclaimer.jsx";
import StatusBanner from "./components/StatusBanner.jsx";
import DemoUnavailablePanel from "./components/DemoUnavailablePanel.jsx";
import JournalPanel from "./components/JournalPanel.jsx";
import BacktestPanel from "./components/BacktestPanel.jsx";

export default function App() {
  const [view, setView] = useState("diagnose");
  const [selectedId, setSelectedId] = useState(pairMeta[0].id);
  const { live, toggleLive, loading, error, liveData, fetchOne } = useLiveMarketData(pairMeta);
  const journal = useJournal();

  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState(null);
  const [checkProgress, setCheckProgress] = useState(null);

  const selectedMeta = pairMeta.find((p) => p.id === selectedId);

  useEffect(() => {
    if (live) fetchOne(selectedMeta);
  }, [live, selectedMeta, fetchOne]);

  // Explicit, not defensive: pair is null exactly when there is nothing
  // to diagnose yet, for one of two distinct reasons — Demo mode has no
  // bundled profile for this pair (see findDemoPair), or Live mode's
  // fetch for this pair hasn't resolved yet. Live mode never falls back
  // to demoPair; the two modes are fully independent (Phase 0 Domain
  // Integrity Audit, see CHANGELOG.md).
  const pair = live ? liveData[selectedId] ?? null : findDemoPair(selectedId);
  const diagnosis = useMemo(() => (pair ? diagnose(pair) : null), [pair]);

  // Opportunity Identity is computed once per (pair, bias) and reused for
  // both display (Opportunity Lookup) and logging, rather than recomputed
  // separately in each place. Both are null together with pair/diagnosis.
  const opportunityId = useMemo(
    () => (pair && diagnosis ? createOpportunityId({ pairId: pair.id, bias: diagnosis.bias }) : null),
    [pair, diagnosis]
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

  const handleLog = () => {
    // ADR-011: computed independently from diagnose(pair), from the same
    // pair — a parallel product of the same input state, not derived from
    // `diagnosis`. diagnosticEngine.js is not touched by this call.
    const evidenceSnapshot = buildEvidenceSnapshot(pair);
    // ADR-012: computed independently from the same `pair`, same as
    // evidenceSnapshot above — a parallel product of this moment's input
    // state, not derived from evidenceSnapshot or Diagnosis. No protected
    // diagnosis/pattern file is touched by this call.
    const chartSnapshot = buildChartSnapshot(pair);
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
      evidenceSnapshot,
      chartSnapshot,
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

    const pairIds = Object.keys(byPair);
    const pairNames = pairIds.map((id) => pairMeta.find((p) => p.id === id)?.name ?? id);
    setCheckProgress({ total: pairIds.length, completed: [], current: pairNames[0] ?? null });

    let resolvedCount = 0;
    let wins = 0;
    let losses = 0;
    const fetchErrors = [];

    for (let i = 0; i < pairIds.length; i++) {
      const pairId = pairIds[i];
      const meta = pairMeta.find((p) => p.id === pairId);
      if (!meta) continue;

      let status = "done";

      try {
        // fetchCandles is automatically paced against Twelve Data's rate
        // limit inside twelveDataClient.js — this loop doesn't need to
        // know the policy or throttle itself. See CHANGELOG.md, Market
        // Data Management Phase 1.
        const candles = await fetchCandles(meta.symbol, "1h", 200);

        for (const entry of byPair[pairId]) {
          const result = resolveOutcome(entry, candles);

          if (result) {
            // ADR-012: postCandles is the same fetched batch resolveOutcome
            // just used, filtered to at-or-after loggedAt — consistent with
            // resolveOutcome's own no-look-ahead filtering. Only attached
            // when the entry actually has a chartSnapshot to attach to
            // (see useJournal.js's recordOutcome); old entries are left as
            // they are, not fabricated.
            journal.recordOutcome(entry.id, {
              ...result,
              postCandles: selectPostCandles(candles, entry.loggedAt),
            });
            resolvedCount++;

            if (result.outcome === "win") wins++;
            if (result.outcome === "loss") losses++;
          }
        }
      } catch (err) {
        status = "error";
        fetchErrors.push(
          `${meta.name}: ${
            err instanceof MarketDataError ? err.message : "fetch failed"
          }`
        );
      }

      setCheckProgress((prev) => ({
        total: prev.total,
        completed: [...prev.completed, { label: meta.name, status }],
        current: pairNames[i + 1] ?? null,
      }));
    }

    setChecking(false);
    setCheckProgress(null);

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
        confidence={diagnosis?.confidence ?? 0}
        bias={diagnosis?.bias ?? "Neutral"}
        live={live}
        onToggleLive={toggleLive}
        onRefresh={() => fetchOne(selectedMeta, { force: true })}
        loading={loading}
      />

      <NavTabs active={view} onChange={setView} />

      {view === "diagnose" && (
        <>
          <StatusBanner live={live} loading={loading} error={error} pair={pair} />

          {!live && !pair && <DemoUnavailablePanel pairName={selectedMeta.name} />}

          {pair && diagnosis && (
            <div className="board">
              <VitalsPanel pair={pair} confidence={diagnosis.confidence} />
              <ChartRead pair={pair} diagnosis={diagnosis} />
              <ConfluencePanel pair={pair} confidence={diagnosis.confidence} />

              <DiagnosisReport
                diagnosis={diagnosis}
                onLog={handleLog}
                onViewJournal={() => setView("journal")}
                existingLogCount={existingMatches.length}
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
          onRecordOutcome={journal.recordOutcome}
          onDelete={journal.deleteEntry}
          onCheckPending={handleCheckPending}
          checking={checking}
          checkMessage={checkMessage}
          checkProgress={checkProgress}
        />
      )}

      {view === "backtest" && <BacktestPanel />}

      <Disclaimer />
    </div>
  );
}
