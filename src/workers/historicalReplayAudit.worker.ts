import { createReplayCashBookCapture } from '../investment/decision/replayCashBookCapture';
import { applyReplayAuditEngineValuation } from '../investment/decision/replayAuditEngineValuation';
import { REPLAY_AUDIT_VALUATION_VERSION } from '../investment/decision/replayAuditValuationVersion';
import { REPLAY_WAIT_PRICE_VOLUME_VERSION, summarizeReplayWaitPriceVolume } from '../investment/decision/priceVolumeEvidence';
import { appendRotationCounterfactualAudit } from '../investment/decision/rotationCounterfactualAudit';
import { hydrateDynamicPortfolioDiscoveryCatalog } from '../investment/decision/dynamicPortfolioDiscovery';
import { runDynamicReplayWithRotationExperiment } from '../investment/decision/replayRotationPolicyExperiment';
import { DynamicHistoricalReplayEngine } from '../investment/decision/dynamicHistoricalReplay';
import { PortfolioDecisionEngine } from '../investment/decision/portfolioDecisionEngine';
import { applyCoreGateV1, applyCoreArchitectureV1 } from '../investment/decision/portfolioCoreGatePolicy';
import type { MultiAssetDataset } from '../investment/portfolioBacktesting/types';
import type { AssetUniverseItem } from '../investment/decision/assetUniverse';
import type { CashBenchmarkMode } from '../investment/decision/cashBenchmark';
import type {
  DynamicReplayFrequency,
  DynamicReplayInitialPortfolio,
  DynamicReplaySignal,
  DynamicReplaySimulationMode
} from '../investment/decision/dynamicHistoricalReplay';
import type { InvestmentHorizonYears, InvestorRiskProfile } from '../investment/decision/types';
import type { SpanishTaxSettings } from '../investment/decision/spanishTaxModel';

interface InitMessage {
  type: 'INIT';
  engineValuationVersion: typeof REPLAY_AUDIT_VALUATION_VERSION;
  dataset: MultiAssetDataset;
  diagnosticDataset?: MultiAssetDataset;
  catalog: AssetUniverseItem[];
  startDate: string;
  frequency: DynamicReplayFrequency;
  initialCapitalEur: number;
  riskProfile: InvestorRiskProfile;
  horizonYears: InvestmentHorizonYears;
  cashBenchmarkMode: CashBenchmarkMode;
  cashBenchmarkAnnualPct: number;
  minimumBars: number;
  taxSettings: SpanishTaxSettings;
  simulationMode?: DynamicReplaySimulationMode;
  initialPortfolio?: DynamicReplayInitialPortfolio;
}

interface RunMessage { type: 'RUN'; endDate: string; runId?: number; verifyEconomicParity?: boolean; }
interface ResetMessage { type: 'RESET'; }
type IncomingMessage = InitMessage | RunMessage | ResetMessage;

interface WorkerScope {
  onmessage: ((event: MessageEvent<IncomingMessage>) => void) | null;
  postMessage: (message: unknown) => void;
}

const workerScope = self as unknown as WorkerScope;
// Production/replay baseline remains structural-core V1. Forward Risk V1/V2/V3/V3.1
// is retired from automatic replay diagnostics after the frozen V3.1 adversarial
// holdout gate returned RETIRE_V3_1_ARCHITECTURE. Historical research scripts remain
// available explicitly, but replay no longer spends time rescanning or fitting them.
const REPLAY_ROTATION_EXPERIMENT = 'CORE_ARCHITECTURE_V1' as const;
const MATERIAL_ACTIONS = new Set(['BUY', 'ADD', 'REDUCE', 'EXIT']);
const AUDIT_BROADCAST_CHANNEL = 'historical-replay-audit-v3';
const auditChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(AUDIT_BROADCAST_CHANNEL);
let configuration: Omit<InitMessage, 'type' | 'dataset' | 'diagnosticDataset'> | null = null;
let sourceDataset: MultiAssetDataset | null = null;

function truncateDataset(dataset: MultiAssetDataset, endDate: string): MultiAssetDataset {
  return {
    ...dataset,
    assets: dataset.assets
      .map(asset => ({ ...asset, bars: asset.bars.filter(bar => bar.timestamp.slice(0, 10) <= endDate) }))
      .filter(asset => asset.bars.length > 0)
  };
}
function effectiveSeededStartDate(dataset: MultiAssetDataset, requestedStartDate: string, portfolio?: DynamicReplayInitialPortfolio): string {
  if (!portfolio?.allocations.length) return requestedStartDate;
  const requiredIds = [...new Set(portfolio.allocations.map(row => row.assetId).filter(Boolean))];
  if (!requiredIds.length) return requestedStartDate;
  const datesByAsset = new Map<string, Set<string>>();
  for (const assetId of requiredIds) {
    const asset = dataset.assets.find(row => row.assetId === assetId);
    if (!asset) throw new Error(`INITIAL_PORTFOLIO_ASSET_DATA_MISSING:${assetId}`);
    datesByAsset.set(assetId, new Set(asset.bars.map(bar => bar.timestamp.slice(0, 10)).filter(date => date >= requestedStartDate)));
  }
  const candidates = [...(datesByAsset.get(requiredIds[0]) ?? new Set<string>())].sort();
  const common = candidates.find(date => requiredIds.every(assetId => datesByAsset.get(assetId)?.has(date)));
  if (!common) throw new Error('INITIAL_PORTFOLIO_COMMON_MARKET_DATE_NOT_FOUND');
  return common;
}
function replayInput(dataset: MultiAssetDataset) {
  if (!configuration) throw new Error('AUDIT_WORKER_NOT_INITIALIZED');
  const startDate = effectiveSeededStartDate(dataset, configuration.startDate, configuration.initialPortfolio);
  return {
    dataset,
    catalog: configuration.catalog,
    startDate,
    frequency: configuration.frequency,
    initialCapitalEur: configuration.initialCapitalEur,
    riskProfile: configuration.riskProfile,
    horizonYears: configuration.horizonYears,
    cashBenchmarkMode: configuration.cashBenchmarkMode,
    cashBenchmarkAnnualPct: configuration.cashBenchmarkAnnualPct,
    minimumBars: configuration.minimumBars,
    taxSettings: configuration.taxSettings,
    simulationMode: configuration.simulationMode ?? 'CUSTODIA_ENGINE',
    captureRotationExecutionAudit: (configuration.simulationMode ?? 'CUSTODIA_ENGINE') === 'CUSTODIA_ENGINE',
    initialPortfolio: configuration.initialPortfolio
  };
}
function compactAuditSignals(signals: DynamicReplaySignal[]): DynamicReplaySignal[] {
  const retained: DynamicReplaySignal[] = [];
  const lastStateByAsset = new Map<string, string>();
  for (const signal of signals) {
    if (signal.executed || MATERIAL_ACTIONS.has(signal.action)) {
      retained.push(signal); lastStateByAsset.delete(signal.assetId); continue;
    }
    const stateKey = [signal.action, signal.timingState ?? '', signal.structuralDowntrend ? 'DOWN' : 'OK', signal.buyTheDipCandidate ? 'DIP' : 'NO_DIP', signal.trendProtectionV1Action ?? ''].join('|');
    if (lastStateByAsset.get(signal.assetId) === stateKey) continue;
    retained.push(signal); lastStateByAsset.set(signal.assetId, stateKey);
  }
  return retained;
}
function selectAuditCarrier(signals: DynamicReplaySignal[]): DynamicReplaySignal | null {
  return signals.find(signal => signal.executed === true)
    ?? signals.find(signal => signal.action === 'REDUCE' || signal.action === 'EXIT')
    ?? signals.find(signal => MATERIAL_ACTIONS.has(signal.action))
    ?? signals[0]
    ?? null;
}

workerScope.onmessage = async (event: MessageEvent<IncomingMessage>) => {
  const message = event.data;
  if (message.type === 'RESET') {
    configuration = null; sourceDataset = null;
    workerScope.postMessage({ type: 'RESET_DONE' }); return;
  }
  if (message.type === 'INIT') {
    if (message.engineValuationVersion !== REPLAY_AUDIT_VALUATION_VERSION) {
      configuration = null; sourceDataset = null;
      workerScope.postMessage({ type: 'ERROR', error: 'REPLAY_AUDIT_VALUATION_VERSION_MISMATCH' }); return;
    }
    const { dataset, type: _type, diagnosticDataset: _diagnosticDataset, ...rest } = message;
    // Workers cannot read the browser's localStorage-backed dynamic registry.
    // Hydrate the already-transferred replay catalogue so DYNAMIC_* stocks and
    // ETFs preserve their existing Yahoo identity inside the exact replay path.
    hydrateDynamicPortfolioDiscoveryCatalog(rest.catalog);
    sourceDataset = dataset; configuration = rest;
    workerScope.postMessage({ type: 'READY', engineValuationVersion: REPLAY_AUDIT_VALUATION_VERSION, researchPriceVolumeVersion: REPLAY_WAIT_PRICE_VOLUME_VERSION, rotationExperiment: REPLAY_ROTATION_EXPERIMENT }); return;
  }
  if (!configuration || !sourceDataset) {
    workerScope.postMessage({ type: 'ERROR', error: 'AUDIT_WORKER_NOT_INITIALIZED', requestedEndDate: message.endDate, ...(message.runId==null?{}:{runId:message.runId}) }); return;
  }

  try {
    const dataset = truncateDataset(sourceDataset, message.endDate);
    const input = replayInput(dataset);
    const referenceInput = message.verifyEconomicParity ? {...structuredClone(input),captureRotationExecutionAudit:false} : null;
    const valuationCapture = createReplayCashBookCapture();
    const baseline = runDynamicReplayWithRotationExperiment({ ...input, researchCashBookCapture: valuationCapture }, REPLAY_ROTATION_EXPERIMENT);
    if (referenceInput) {
      if (input.simulationMode === 'HOLD_ONLY') throw new Error('PARITY_REQUIRES_CUSTODIA_ENGINE');
      if (!dataset.assets.length || dataset.assets.some(asset => asset.provenance?.sourceType !== 'REAL')) throw new Error('PARITY_REQUIRES_REAL_DATA');
      const reference = DynamicHistoricalReplayEngine.run(referenceInput, evaluation =>
        applyCoreArchitectureV1(evaluation, applyCoreGateV1(evaluation, PortfolioDecisionEngine.evaluate(evaluation))));
      const signals = (rows: DynamicReplaySignal[]) => rows.map(row => {
        const { auditExtensions: _audit, ...rest } = row as DynamicReplaySignal & { auditExtensions?: unknown };
        return rest;
      });
      const comparisons = {
        decisions: [baseline.decisions, reference.decisions],
        signals: [signals(baseline.signals), signals(reference.signals)],
        events: [baseline.events, reference.events],
        equityPath: [baseline.equityPath, reference.equityPath],
        finalValueEur: [baseline.finalValueEur, reference.finalValueEur],
        totalFeesEur: [baseline.totalFeesEur, reference.totalFeesEur],
        allCashFinalEur: [baseline.allCashFinalEur, reference.allCashFinalEur],
        staticBuyHoldFinalEur: [baseline.staticBuyHoldFinalEur, reference.staticBuyHoldFinalEur]
      };
      const mismatches = Object.entries(comparisons).filter(([, pair]) => JSON.stringify(pair[0]) !== JSON.stringify(pair[1])).map(([key]) => key);
      if (mismatches.length) throw new Error('ECONOMIC_PARITY_FAIL:' + mismatches.join(','));
      baseline.notes.push('ECONOMIC_PARITY_PASS: mismo dataset REAL, señales, operaciones, patrimonio, comisiones y benchmarks; decisiones ' + baseline.decisions + ', capital final ' + baseline.finalValueEur);
    }
    const audited = input.simulationMode === 'HOLD_ONLY'
      ? baseline
      : appendRotationCounterfactualAudit({ result: baseline, dataset, catalog: configuration.catalog });
    const result = applyReplayAuditEngineValuation(audited, input, valuationCapture);

    // Diagnostic only: evaluate the complete original WAIT ledger before compaction.
    const researchPriceVolumeOutcomes = input.simulationMode === 'HOLD_ONLY' ? undefined
      : summarizeReplayWaitPriceVolume({ signals: result.signals, dataset, catalog: configuration.catalog });
    const fullSignalCount = result.signals.length;
    result.signals = compactAuditSignals(result.signals);
    const structuralCoreBenchmark = {
      available: result.structuralCoreBenchmarkFinalEur != null,
      assetId: result.structuralCoreBenchmarkAssetId,
      ticker: result.structuralCoreBenchmarkTicker,
      startDate: result.structuralCoreBenchmarkStartDate,
      endDate: result.structuralCoreBenchmarkEndDate,
      finalEur: result.structuralCoreBenchmarkFinalEur,
      returnPct: result.structuralCoreBenchmarkReturnPct,
      cagrPct: result.structuralCoreBenchmarkCagrPct,
      maxDrawdownPct: result.structuralCoreBenchmarkMaxDrawdownPct,
      excessFinalEur: result.excessFinalEurVsStructuralCore,
      excessReturnPctPoints: result.excessReturnVsStructuralCorePctPoints,
      beats: result.beatsStructuralCoreBenchmark
    };

    const auditCarrier = selectAuditCarrier(result.signals) as (DynamicReplaySignal & { auditExtensions?: Record<string, unknown> }) | null;
    if (auditCarrier) {
      auditCarrier.auditExtensions = {
        ...(auditCarrier.auditExtensions ?? {}),
        structuralCoreBenchmark,
        ...(researchPriceVolumeOutcomes ? { researchPriceVolumeOutcomes } : {}),
        replayPolicy: REPLAY_ROTATION_EXPERIMENT,
        forwardRiskResearchStatus: 'RETIRED_FROM_REPLAY_V3_1_ADVERSARIAL_HOLDOUT_FAILED'
      };
    }
    auditChannel?.postMessage({ type: 'STRUCTURAL_CORE_BENCHMARK', benchmark: structuralCoreBenchmark });

    workerScope.postMessage({
      type: 'RESULT',
      engineValuationVersion: REPLAY_AUDIT_VALUATION_VERSION,
      requestedEndDate: message.endDate,
      ...(message.runId==null?{}:{runId:message.runId}),
      result: { ...result, ...(researchPriceVolumeOutcomes ? { researchPriceVolumeOutcomes } : {}) },
      rotationExperiment: REPLAY_ROTATION_EXPERIMENT,
      trendProtectionV2Counterfactual: false,
      forwardRiskResearchData: null,
      forwardRiskForecastV1: null,
      forwardRiskForecastV2: null,
      forwardRiskForecastV3: null,
      forwardRiskForecastV31: null,
      forwardRiskResearchStatus: 'RETIRED_FROM_REPLAY_V3_1_ADVERSARIAL_HOLDOUT_FAILED',
      fullSignalCount,
      retainedSignalCount: result.signals.length
    });
  } catch (error: any) {
    workerScope.postMessage({ type: 'ERROR', error: error?.message || String(error), requestedEndDate: message.endDate, ...(message.runId==null?{}:{runId:message.runId}) });
  }
};
