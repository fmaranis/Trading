import { spawn } from 'node:child_process';
import { anchorQueryEnd, assertCompleteResearchSession } from './forwardRiskCollectionIntegrity';
import { verifyR3Seal } from './phase6ForwardRiskContextStageAR3Seal';
import { HistoricalMarketDataService } from '../src/investment/data/marketData/historicalMarketDataService';
import { MarketDataProviderRegistry } from '../src/investment/data/marketData/registry';
import { RealMarketDataProvider } from '../src/investment/data/marketData/providers/realMarketDataProvider';
import { AssetUniverseScanner } from '../src/investment/decision/assetUniverseScanner';
import { EUR_ASSET_UNIVERSE, type AssetUniverseItem } from '../src/investment/decision/assetUniverse';
import { historicalCashBenchmarkAnnualPct } from '../src/investment/decision/cashBenchmark';
import { resolveForwardRiskContextV1 } from '../src/investment/decision/forwardRiskContextV1';
import { loadForwardRiskMacroDataV5VintageSafe } from '../src/investment/decision/forwardRiskMacroDataV5VintageSafe';
import { loadForwardRiskOptionsDataV7, type ForwardRiskOptionsDataV7 } from '../src/investment/decision/forwardRiskOptionsDataV7';
import { runForwardRiskOptionsV7 } from '../src/investment/decision/forwardRiskOptionsV7';
import { runForwardRiskVulnerabilityV5 } from '../src/investment/decision/forwardRiskVulnerabilityV5';
import { PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_PROTOCOL as STAGE_A } from '../src/investment/decision/phase6ForwardRiskContextStageAR3Protocol';
import { PortfolioCandidateGate } from '../src/investment/decision/portfolioCandidateGate';
import {
  appendPhase6StageAR3Observations,
  markPhase6StageAR3Opened,
  sha256Canonical,
  type Phase6StageAR3ProspectiveState,
  type Phase6StageAR3SignalObservation
} from './phase6ForwardRiskContextStageAR3ProspectiveProtocol';
import { loadPhase6StageAR3DurableState, savePhase6StageAR3DurableState } from './phase6ForwardRiskContextStageAR3StateStore';

const MAX_CATCH_UP_SESSIONS_PER_RUN = 5;
const SAMPLE_ASSET_IDS = new Set<string>(STAGE_A.sample.assets.map(row => row.assetId));
const SAMPLE_CATALOG = EUR_ASSET_UNIVERSE.filter(asset => SAMPLE_ASSET_IDS.has(asset.assetId));

type DraftObservation = Omit<Phase6StageAR3SignalObservation, 'previousObservationHashSha256' | 'observationHashSha256'>;

function isoDate(value: string): string { return value.slice(0, 10); }
function todayIso(): string { return new Date().toISOString().slice(0, 10); }
function assertFrozenCatalog(catalog: AssetUniverseItem[], expected: readonly { assetId: string; ticker: string }[], label: string): void {
  const actual = new Map(catalog.map(row => [row.assetId, row.ticker] as const));
  for (const row of expected) if (actual.get(row.assetId) !== row.ticker) throw new Error(`${label}_CATALOG_MISMATCH:${row.assetId}`);
  if (actual.size !== expected.length) throw new Error(`${label}_CATALOG_SIZE_MISMATCH:${actual.size}:${expected.length}`);
}
async function waitForHealth(url: string, timeoutMs = 30_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { const response = await fetch(url); if (response.ok) return true; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return false;
}
function filterOptionsToDate(data: ForwardRiskOptionsDataV7, endDate: string): ForwardRiskOptionsDataV7 {
  const entries = Object.entries(data.series).map(([key, series]) => {
    const points = series.points.filter(point => point.date <= endDate);
    return [key, { ...series, points, firstDate: points[0]?.date ?? null, lastDate: points.at(-1)?.date ?? null }] as const;
  });
  return { ...data, series: Object.fromEntries(entries) as ForwardRiskOptionsDataV7['series'] };
}
function completedInformationSessions(anchorDates: string[], existingState: Phase6StageAR3ProspectiveState): Array<{ informationDate: string; successorDate: string }> {
  const expectedPerDate = STAGE_A.sample.assets.length;
  const counts = new Map<string, number>();
  for (const row of existingState.observations) counts.set(row.informationDate, (counts.get(row.informationDate) ?? 0) + 1);
  for (const [date, count] of counts) if (count !== expectedPerDate) throw new Error(`PHASE6_STAGE_A_R3_PARTIAL_DURABLE_SESSION:${date}:${count}`);
  const sessions: Array<{ informationDate: string; successorDate: string }> = [];
  for (let i = 0; i < anchorDates.length - 1; i++) {
    const informationDate = anchorDates[i];
    if (informationDate < STAGE_A.sample.predictionStartDate || informationDate > STAGE_A.sample.predictionEndDate) continue;
    if (counts.has(informationDate)) continue;
    sessions.push({ informationDate, successorDate: anchorDates[i + 1] });
    if (sessions.length >= MAX_CATCH_UP_SESSIONS_PER_RUN) break;
  }
  return sessions;
}

async function main() {
  assertFrozenCatalog(SAMPLE_CATALOG, STAGE_A.sample.assets, 'PHASE6_STAGE_A_R3_SAMPLE');
  if (!SAMPLE_CATALOG.some(row => row.assetId === 'EUNL')) throw new Error('PHASE6_STAGE_A_R3_EUNL_SIGNAL_ANCHOR_MISSING');
  verifyR3Seal();
  if (todayIso() < STAGE_A.sample.predictionStartDate) {
    console.log('PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_COLLECTOR_RESULT');
    console.log(JSON.stringify({version: STAGE_A.version, status:'WAITING_FOR_FROZEN_WINDOW', predictionStartDate: STAGE_A.sample.predictionStartDate, outcomeAccessed:false, productionDefault:'LEGACY'}));
    return;
  }

  if (!process.env.FRED_API_KEY?.trim()) throw new Error('FRED_API_KEY_REQUIRED');
  const nowIso = new Date().toISOString();
  let durable = await loadPhase6StageAR3DurableState(nowIso);
  let state = durable.state;
  let remoteBlobSha = durable.remoteBlobSha;

  // The durable OPENED marker is committed before the first market request. If
  // a provider fails afterwards, the sample is still correctly recorded as
  // opened/consumed and the missing session remains eligible only for the
  // deterministic post-freeze causal catch-up frozen in Stage A.
  if (state.sampleState === 'NOT_OPENED') {
    state = markPhase6StageAR3Opened(state, nowIso);
    const opened = await savePhase6StageAR3DurableState(state, remoteBlobSha);
    remoteBlobSha = opened.remoteBlobSha;
    durable = { ...durable, state, existed: true, remoteBlobSha, persistence: opened.persistence };
  }
  if (state.sampleState !== 'OPENED_COLLECTING') throw new Error(`PHASE6_STAGE_A_R3_COLLECTION_NOT_OPEN:${state.sampleState}`);

  let server: ReturnType<typeof spawn> | null = null;
  let ownsServer = false;
  const healthUrl = 'http://127.0.0.1:3000/api/health';
  try {
    if (!(await waitForHealth(healthUrl, 1500))) {
      server = spawn('npm', ['run', 'dev'], { stdio: ['ignore', 'inherit', 'inherit'], shell: process.platform === 'win32', env: { ...process.env, DISABLE_HMR: 'true' } });
      ownsServer = true;
      if (!(await waitForHealth(healthUrl, 30_000))) throw new Error('PHASE6_STAGE_A_R3_LOCAL_SERVER_NOT_HEALTHY');
    }

    const registry = new MarketDataProviderRegistry();
    registry.register(new RealMarketDataProvider('http://127.0.0.1:3000/api/market-data/history'));
    registry.setDefaultProvider('yahoo_finance');
    HistoricalMarketDataService.setRegistry(registry);

    // Only completed calendar days can supply the real successor date.
    const completedDay = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const marketEndDate = anchorQueryEnd(completedDay, STAGE_A.sample.predictionEndDate);
    const anchorScan = await AssetUniverseScanner.scan(
      SAMPLE_CATALOG.filter(asset => asset.assetId === STAGE_A.observationContinuity.anchorAssetId),
      STAGE_A.sample.historyWarmupStartDate,
      marketEndDate,
      { forceRefresh: false, concurrency: 1, maxSelected: 1, minimumBars: STAGE_A.sample.minimumCandidateHistoryBarsAtInformationDate, maxDataAgeDays: 7, currentOpenDiscovery: false }
    );
    const anchor = anchorScan.acceptedDataset.assets.find(row => row.assetId === STAGE_A.observationContinuity.anchorAssetId);
    if (!anchor || anchor.provenance.sourceType !== 'REAL') throw new Error('PHASE6_STAGE_A_R3_REAL_ANCHOR_UNAVAILABLE');
    const anchorDates = [...new Set(anchor.bars.map(bar => isoDate(bar.timestamp)).filter(date => date <= marketEndDate))].sort();
    for (const date of new Set(state.observations.map(row => row.informationDate))) if (!anchorDates.includes(date)) throw new Error('PHASE6_STAGE_A_R3_ANCHOR_HISTORY_CHANGED:' + date);
    const pendingSessions = completedInformationSessions(anchorDates, state);

    if (!pendingSessions.length) {
      console.log('PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_COLLECTOR_RESULT');
      console.log(JSON.stringify({
        version: STAGE_A.version,
        status: 'NO_MATURE_INFORMATION_SESSION_TO_COLLECT',
        sampleState: state.sampleState,
        openedAt: state.openedAt,
        observationCount: state.observationCount,
        lastInformationDate: state.lastInformationDate,
        productionDefault: STAGE_A.productionDefault,
        economicPolicyDefined: STAGE_A.economicPolicyDefined,
        outcomeAccessed: false,
        persistence: durable.persistence
      }, null, 2));
      return;
    }

    const lastInformationDate = pendingSessions.at(-1)!.informationDate;
    const macro = await loadForwardRiskMacroDataV5VintageSafe(STAGE_A.sample.historyWarmupStartDate, lastInformationDate);
    // Only explicit ALFRED archival gaps entirely before the fresh window are accepted.
    const historicalGap = (failure: string) => {
      const match = failure.match(/^[A-Z0-9]+:PARTIAL_ALFRED_COVERAGE:(.+)$/);
      return Boolean(match && match[1].split(',').every(window => {
        const dates = window.match(/^(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})$/);
        return dates && dates[2] < STAGE_A.sample.predictionStartDate;
      }));
    };
    if (!macro.pointInTimeVintageSafe || macro.source !== 'FRED_API_ALFRED_REALTIME_PERIODS' || macro.failures.some(failure => !historicalGap(failure))) {
      throw new Error('PHASE6_STAGE_A_R3_MACRO_PROVIDER_FAILURE:' + macro.failures.join('|'));
    }
    const options = filterOptionsToDate(await loadForwardRiskOptionsDataV7(), lastInformationDate);
    if (options.source !== 'CBOE_PUBLIC_HISTORICAL_CSV' || options.failures.length) throw new Error('PHASE6_STAGE_A_R3_OPTIONS_PROVIDER_FAILURE');
    let sessionsCollected = 0;
    for (const { informationDate, successorDate } of pendingSessions) {
      // The anchor scan is used as a calendar. No successor bar is passed to the scoring engines.
      const coreBars = anchor.bars.filter(bar => isoDate(bar.timestamp) <= informationDate).sort((a,b) => a.timestamp.localeCompare(b.timestamp));
      if (new Set(coreBars.map(bar => isoDate(bar.timestamp))).size !== coreBars.length) throw new Error('PHASE6_STAGE_A_R3_DUPLICATE_CORE_SESSION:' + informationDate);
      if (coreBars.length < STAGE_A.sample.minimumSignalCalibrationBarsBeforePredictionWindow || isoDate(coreBars.at(-1)?.timestamp ?? '') !== informationDate) {
        throw new Error('PHASE6_STAGE_A_R3_INVALID_CORE_PREFIX:' + informationDate);
      }
      const macroPrefix = { ...macro, endDate: informationDate, series: macro.series.map(series => ({
        ...series, observations: series.observations.filter(row => row.date <= informationDate)
      })) };
      const v5 = runForwardRiskVulnerabilityV5({
        dataset: { timeframe: '1d', assets: [{ ...anchor, bars: coreBars }] },
        macroData: macroPrefix, startDate: informationDate, endDate: informationDate,
        signalOnlyNextExecutionDate: successorDate
      });
      const optionsPrefix = filterOptionsToDate(options, informationDate);
      const v7 = runForwardRiskOptionsV7({
        coreBars, optionsData: optionsPrefix,
        startDate: informationDate, endDate: informationDate,
        signalOnlyNextExecutionDate: successorDate
      });
      const p5 = v5.points.find(point => point.informationDate === informationDate && point.executionDate === successorDate);
      const p7 = v7.points.find(point => point.informationDate === informationDate && point.executionDate === successorDate);
      if (!p5 || !p7 || v5.episodeAudits.length || v7.episodeAudits.length) throw new Error('PHASE6_STAGE_A_R3_EXACT_CAUSAL_POINT_UNAVAILABLE:' + informationDate);
      const context = resolveForwardRiskContextV1({ v5VulnerabilityScorePct: p5.vulnerabilityScorePct, v7OptionsScorePct: p7.signalScorePct });
      const signalInputSha256 = sha256Canonical({informationDate, successorDate, coreBars, macroSeries:macroPrefix.series, optionsSeries:Object.values(optionsPrefix.series).map(series => ({id:series.id,points:series.points}))});
      const scan = await AssetUniverseScanner.scan(
        SAMPLE_CATALOG,
        STAGE_A.sample.historyWarmupStartDate,
        informationDate,
        { forceRefresh: false, concurrency: 3, maxSelected: 10, minimumBars: STAGE_A.sample.minimumCandidateHistoryBarsAtInformationDate, maxDataAgeDays: 7, currentOpenDiscovery: false }
      );
      const gate = PortfolioCandidateGate.apply(scan, historicalCashBenchmarkAnnualPct(informationDate), 10, 'LEGACY');
      const candidateById = new Map(scan.candidates.map(candidate => [candidate.asset.assetId, candidate] as const));
      const gateById = new Map(gate.entries.map(entry => [entry.assetId, entry] as const));
      assertCompleteResearchSession(informationDate, STAGE_A.sample.assets.map(row => row.assetId), context.status === 'AVAILABLE', STAGE_A.sample.assets.map(frozen => {
        const candidate = candidateById.get(frozen.assetId);
        return {
          assetId: frozen.assetId,
          accepted: candidate?.status === 'ACCEPTED',
          real: candidate?.response?.provenance?.sourceType === 'REAL' && candidate.response.bars.every(bar => isoDate(bar.timestamp) <= informationDate),
          asOfDate: candidate?.asOfDate ?? null,
          gatePresent: gateById.has(frozen.assetId)
        };
      }));
      const collectedAt = new Date().toISOString();
      const rows: DraftObservation[] = STAGE_A.sample.assets.map(frozen => {
        const candidate = candidateById.get(frozen.assetId);
        const entry = gateById.get(frozen.assetId);
        const real = candidate?.status === 'ACCEPTED' && candidate.response?.provenance?.sourceType === 'REAL';
        return {
          id: `${informationDate}:${frozen.assetId}`,
          informationDate,
          executionDate: successorDate,
          signalInputSha256,
          candidateInputSha256: sha256Canonical({assetId:frozen.assetId,bars:candidate!.response!.bars,provider:candidate!.response!.provenance.provider ?? null}),
          macroCoverageGaps: [...macro.failures],
          assetId: frozen.assetId,
          ticker: frozen.ticker,
          gateStatus: real && entry?.status === 'ELIGIBLE' ? 'ELIGIBLE' : 'REJECTED',
          gateReason: real ? (entry?.reason ?? 'GATE_ENTRY_MISSING') : (candidate?.reason ?? 'REAL_DATA_UNAVAILABLE'),
          contextStatus: context.status,
          v5VulnerabilityScorePct: context.v5VulnerabilityScorePct,
          v7OptionsScorePct: context.v7OptionsScorePct,
          contextScorePct: context.contextScorePct,
          highRiskContext: context.highRiskContext,
          source: context.source,
          marketDataSourceType: real ? 'REAL' : 'UNAVAILABLE',
          collectedAt
        };
      });
      state = appendPhase6StageAR3Observations(state, rows, collectedAt);
      const saved = await savePhase6StageAR3DurableState(state, remoteBlobSha);
      remoteBlobSha = saved.remoteBlobSha;
      durable = { ...durable, state, existed: true, remoteBlobSha, persistence: saved.persistence };
      sessionsCollected++;
    }

    console.log('PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_COLLECTOR_RESULT');
    console.log(JSON.stringify({
      version: STAGE_A.version,
      status: 'PROSPECTIVE_SIGNAL_COLLECTION_UPDATED',
      sampleState: state.sampleState,
      openedAt: state.openedAt,
      sessionsCollected,
      collectedInformationDates: pendingSessions.map(row => row.informationDate),
      observationsAdded: sessionsCollected * STAGE_A.sample.assets.length,
      observationCount: state.observationCount,
      lastInformationDate: state.lastInformationDate,
      productionDefault: STAGE_A.productionDefault,
      economicPolicyDefined: STAGE_A.economicPolicyDefined,
      outcomeAccessed: false,
      deterministicPostFreezeCausalCatchUp: true,
      successorSessionUsedOnlyForSignalMaterialization: true,
      successorPricesPassedToScores: false,
      scoreOnlyWithoutOutcomeAudit: true,
      persistence: durable.persistence
    }, null, 2));
  } finally {
    if (ownsServer && server) server.kill('SIGTERM');
  }
}

// Legacy filename retained to reuse the existing validation job; R2 cannot be written here.
(async () => {
  if (!process.argv.includes('--r3')) throw new Error('PHASE6_R2_ARCHIVED_USE_R3_JOB');
  await main();
})().catch(error => {
  console.error('PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_COLLECTOR_FATAL', error);
  process.exit(1);
});
