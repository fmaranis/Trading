import { createReplayRotationExecutionAudit, type ReplayRotationExecutionAudit } from './replayRotationExecutionAudit';
import { beginReplayCashBookCapture, type ReplayCashBookCapture } from './replayCashBookCapture';
import { replayChronologyError } from './replayChronologyDiagnostic';
import { createReplaySynchronizedBatchQueue } from './replaySynchronizedBatchQueue';
import { consumeReplayFiscalLots, deferredReplayFiscalLots, fiscalBasis, type ReplayFiscalLot } from './replayFiscalLots';
import type { MultiAssetDataset } from '../portfolioBacktesting/types';
import type { AssetUniverseItem } from './assetUniverse';
import type { AssetScanCandidate, AssetUniverseScanResult } from './assetUniverseScanner';
import { executionPolicyForCapital } from './adaptiveExecutionPolicy';
import { assessAgainstCashBenchmark, beginIndependentReplayCashPath, DEFAULT_CASH_BENCHMARK_ANNUAL_PCT, activeReplayCashContextSnapshot, activeReplayCashTaxSettings, activeReplaySavingsIncomeBeforeCurrentYear, recordActiveReplayRealizedGain, setActiveReplayCashDate } from './cashBenchmark';
import { brokerCommission, rebalanceCostAware } from './costAwareExecutionPolicy';
import type { EntryTimingSetup, EntryTimingState } from './entryTiming';
import { HistoricalDecisionReplayEngine } from './historicalDecisionReplay';
import { InvestmentDecisionEngine } from './investmentDecisionEngine';
import { PortfolioCandidateGate } from './portfolioCandidateGate';
import { PortfolioDecisionEngine, type PortfolioDecisionResult, type PortfolioPositionDecision } from './portfolioDecisionEngine';
import { assessDeteriorationStreak, classifyPositionHealth, isDiversifiedCoreCategory, type PortfolioPositionHealthSnapshot, type PositionHealthContext } from './portfolioPositionHealth';
import { accrueRemuneratedCash, allCashBenchmark } from './remuneratedCash';
import {
  allCashBenchmarkWithAppliedFlows,
  cashFlowAdjustedPerformance,
  projectIndependentReplayCashBenchmark,
  normalizeReplayExternalCashFlows,
  type DynamicReplayAppliedCashFlow,
  type DynamicReplayExternalCashFlow
} from './replayExternalCashFlows';
import { estimateSpanishTaxOnRealizedGain, type SpanishTaxSettings } from './spanishTaxModel';
import { StrategyConsensusEngine, type StrategyConsensusAssessment, type TrendStructureState } from './strategyConsensusEngine';
import { classifyTrendProtectionV1, type TrendProtectionAction } from './trendProtectionPolicy';
import type { FundPosition } from './fundPortfolio';
import type { InvestmentDecisionResult, InvestmentHorizonYears, InvestorRiskProfile } from './types';
import type { UserPortfolioState } from './userPortfolio';

export type DynamicReplayFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';
export type DynamicReplaySignalAction = 'BUY' | 'ADD' | 'HOLD' | 'WATCH' | 'AVOID' | 'REDUCE' | 'EXIT';
export type DynamicReplayEventType = 'BUY' | 'ADD' | 'REDUCE' | 'EXIT' | 'TRANSFER';
export type DynamicReplayDeploymentSession = 1 | 5 | 20 | 60;
export type DynamicReplaySimulationMode = 'CUSTODIA_ENGINE' | 'HOLD_ONLY';
export type DynamicReplayInitialPortfolioSource = 'ZERO' | 'MANUAL' | 'CURRENT_PORTFOLIO';
export type DynamicReplayResearchDirectSelectorPolicy = 'TIMESFM_DIRECT_SELECTOR_V1' | 'TIMESFM_PANEL_STICKY_SELECTOR_V1';

export interface DynamicReplayResearchDirectSelector {
  policy: DynamicReplayResearchDirectSelectorPolicy;
  selectionsByDate: Record<string, string>;
}

/** Opt-in only: a from-cash passive comparison, never initial holdings supplied by user. */
export interface DynamicReplayResearchStaticBuyHold {
  targetWeights: Record<string, number>;
  /** Frozen one-way execution slippage, percent of adjusted NEXT_OPEN. */
  slippagePct: number;
  /** Sell at last common session NEXT_OPEN based on the previous session. */
  liquidateAtEnd: true;
}

export interface DynamicReplayInitialAllocation {
  assetId: string;
  amountEur: number;
}

export interface DynamicReplayInitialPortfolio {
  source: Exclude<DynamicReplayInitialPortfolioSource, 'ZERO'>;
  cashEur: number;
  allocations: DynamicReplayInitialAllocation[];
}

export interface DynamicReplaySignal {
  id: string;
  signalDate: string;
  executionDate: string | null;
  assetId: string;
  ticker: string;
  action: DynamicReplaySignalAction;
  targetWeight: number;
  currentWeight: number;
  recommendedAmountEur: number;
  consensusScore: number | null;
  favorableVotes: number | null;
  unfavorableVotes: number | null;
  structuralDowntrend: boolean;
  buyTheDipCandidate: boolean;
  timingState: EntryTimingState | null;
  timingSetup: EntryTimingSetup | null;
  timingScore: number | null;
  suggestedInitialFraction: number | null;
  positionCurrentReturnPct?: number | null;
  positionMfePct?: number | null;
  positionGivebackFromMfePctPoints?: number | null;
  positionDeteriorationStreakSessions?: number | null;
  positionIsDiversifiedCore?: boolean | null;
  trendProtectionV1Action?: TrendProtectionAction | null;
  trendProtectionV1SuggestedReductionPct?: number | null;
  trendProtectionV1WinnerProtectionArmed?: boolean | null;
  trendProtectionV1LoserFailureArmed?: boolean | null;
  trendProtectionV1Reason?: string | null;
  trendStructureState?: TrendStructureState | null;
  trendSlope20AnnualizedPct?: number | null;
  trendSlope60AnnualizedPct?: number | null;
  trendSlopeAccelerationPctPoints?: number | null;
  trendSma20SlopeAnnualizedPct?: number | null;
  trendBreakdown20?: boolean | null;
  isInitialAllocation?: boolean;
  /** Opt-in diagnostic, absent from ordinary production/replay results. */
  researchDecisionReach?: {
    gateStatus: 'ELIGIBLE' | 'REJECTED' | 'UNKNOWN';
    gateReason: string | null;
    selectedInGateTopN: boolean;
    presentInOpportunityPool: boolean;
    presentInAllocatorShortlist: boolean;
    allocatorNonFundingReason: string | null;
    baseDeployableToAssetsEur: number | null;
    /** No orders: relative momentum, overlapping close returns, fees and tax uncertainty. */
    capitalMobilityComparison?: {
      candidatePoolCount: number;
      displayedCandidateCount: number;
      comparedPairs: NonNullable<NonNullable<PortfolioDecisionResult['researchReachTrace']>['capitalMobilityShadow']>['potentialPairs'];
    };
  };
  executed: boolean;
  unitsDelta: number;
  notionalEur: number;
  feeEur: number;
  realizedGainEur: number;
  estimatedTaxEur: number;
  taxDeferredTransferEur: number;
  executionPriceEur: number | null;
  reason: string;
}

export interface DynamicReplayEvent {
  id: string;
  date: string;
  type: DynamicReplayEventType;
  ticker?: string;
  sourceTicker?: string;
  targetTicker?: string;
  amountEur: number;
  feeEur: number;
  taxEur: number;
  realizedGainEur: number;
  label: string;
  detail: string;
}

export interface DynamicReplayEquityPoint {
  date: string;
  equityEur: number;
  cashEur: number;
  investedEur: number;
  cashBenchmarkEur: number;
  regime: string;
  method: string;
  externalCashFlowEur?: number;
  cumulativeNetExternalCashFlowEur?: number;
  cashFlowAdjustedEquityEur?: number;
}

export interface DynamicReplayDeploymentHorizon {
  sessionsFromStart: DynamicReplayDeploymentSession;
  date: string | null;
  netCommittedEur: number | null;
  netCommittedPctOfInitialCapital: number | null;
  investedMarketValueEur: number | null;
  investedPctOfEquity: number | null;
}

export interface DynamicReplayTimingStateCounts {
  WAIT: number;
  ENTRY_READY: number;
  ENTRY_STRONG: number;
}

export interface DynamicReplayTrendProtectionV1Counts {
  HOLD: number;
  WATCH: number;
  REDUCE: number;
  EXIT: number;
  winnerProtectionArmed: number;
  loserFailureArmed: number;
  earlierProtectionCandidates: number;
}

export interface DynamicHistoricalReplayResult {
  requestedStartDate: string;
  /** Present when seeded cash or dated external flows require accounting before the first causal review. */
  firstCausalDecisionDate?: string;
  startDate: string;
  endDate: string;
  frequency: DynamicReplayFrequency;
  initialCapitalEur: number;
  simulationMode?: DynamicReplaySimulationMode;
  initialPortfolioSource?: DynamicReplayInitialPortfolioSource;
  externalCashFlowMode: 'NONE' | 'EXPLICIT';
  appliedExternalCashFlows: DynamicReplayAppliedCashFlow[];
  totalExternalContributionsEur: number;
  totalExternalWithdrawalsEur: number;
  netExternalCashFlowEur: number;
  cashFlowAdjustedProfitEur: number;
  cashFlowAdjustedReturnPct: number;
  finalValueEur: number;
  totalReturnPct: number;
  staticBuyHoldFinalEur: number | null;
  staticBuyHoldReturnPct: number | null;
  allCashFinalEur: number;
  allCashReturnPct: number;
  excessFinalEurVsStatic: number | null;
  excessReturnVsStaticPctPoints: number | null;
  excessFinalEurVsCash: number;
  excessReturnVsCashPctPoints: number;
  decisionPathMaxDrawdownPct: number;
  decisions: number;
  materialSignals: number;
  executedBuys: number;
  executedAdds: number;
  executedReductions: number;
  executedExits: number;
  timingStateCounts: DynamicReplayTimingStateCounts;
  trendProtectionV1Counts: DynamicReplayTrendProtectionV1Counts;
  deploymentHorizons: DynamicReplayDeploymentHorizon[];
  totalFeesEur: number;
  totalEstimatedTaxEur: number;
  totalTransferredEur: number;
  cashInterestEur: number;
  taxMethod: 'CONFIGURED_PROGRESSIVE' | 'CONSERVATIVE_MAX_RATE';
  operationalParity: 'CURRENT_IN_UNIVERSE_CHAIN' | 'HOLD_ONLY_NO_DECISIONS';
  /** Optional actual rotation identity and execution observations, never policy. */
  rotationExecutionAudit?: ReplayRotationExecutionAudit;
  signals: DynamicReplaySignal[];
  events: DynamicReplayEvent[];
  equityPath: DynamicReplayEquityPoint[];
  notes: string[];
}

interface ReplayLot {
  units: number;
  costEur: number;
  acquisitionDate: string;
}

interface Holding {
  assetId: string;
  ticker: string;
  instrumentType: 'ETF_ETC' | 'MUTUAL_FUND';
  units: number;
  lots: ReplayLot[];
  // Market lots continue to drive holding/health/accounting display; separate fiscal FIFO tracks deferred basis.
  fiscalLots: ReplayFiscalLot[];
  initialStateFractional?: boolean;
}

interface PlannedSignal {
  signal: DynamicReplaySignal;
  assessment: StrategyConsensusAssessment | null;
  rotationPairAssetId?: string | null;
}

interface ExecutedSale {
  plan: PlannedSignal;
  holdingType: 'ETF_ETC' | 'MUTUAL_FUND';
  grossEur: number;
  feeEur: number;
  costBasisEur: number;
  fiscalConsumed: ReplayFiscalLot[];
  realizedGainEur: number;
  transferPlannedEur: number;
  transferRemainingEur: number;
}

interface DecisionState {
  date: string;
  regime: string;
  method: string;
}

interface ReplayPositionHealthState {
  mfePct: number;
}

const DEFAULT_TAX_SETTINGS: SpanishTaxSettings = { priorSavingsTaxableBaseEur: 0, contextConfirmed: false };
const DEPLOYMENT_SESSIONS: readonly DynamicReplayDeploymentSession[] = [1, 5, 20, 60];

function isoDate(timestamp: string): string { return timestamp.slice(0, 10); }
function clamp(x: number, min: number, max: number): number { return Math.min(max, Math.max(min, x)); }
function pctReturn(prices: number[], lookback: number): number | null {
  if (prices.length <= lookback) return null;
  const a = prices[prices.length - 1 - lookback];
  const b = prices.at(-1)!;
  return a > 0 ? (b / a - 1) * 100 : null;
}
function annualizedVolatility(prices: number[], lookback = 60): number | null {
  const slice = prices.slice(-Math.min(prices.length, lookback + 1));
  if (slice.length < 3) return null;
  const returns: number[] = [];
  for (let i = 1; i < slice.length; i++) returns.push(Math.log(slice[i] / slice[i - 1]));
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, returns.length - 1);
  return Math.sqrt(variance) * Math.sqrt(252) * 100;
}
function maxDrawdown(prices: number[], lookback = 252): number | null {
  const slice = prices.slice(-Math.min(prices.length, lookback));
  if (!slice.length) return null;
  let peak = slice[0];
  let max = 0;
  for (const price of slice) {
    peak = Math.max(peak, price);
    if (peak > 0) max = Math.max(max, (peak - price) / peak * 100);
  }
  return max;
}
function scoreCandidate(m20: number | null, m60: number | null, m120: number | null, vol: number | null, dd: number | null, defensive: boolean): number {
  const momentum = (m20 ?? 0) * 0.20 + (m60 ?? 0) * 0.35 + (m120 ?? 0) * 0.45;
  const riskPenalty = (vol ?? 30) * 0.30 + (dd ?? 25) * 0.25;
  return momentum - riskPenalty + (defensive ? 2.5 : 0);
}
function latestDatasetDate(dataset: MultiAssetDataset): string {
  const dates = dataset.assets.flatMap(asset => asset.bars.slice(-1).map(bar => isoDate(bar.timestamp))).sort();
  if (!dates.length) throw new Error('No hay barras para replay dinámico.');
  return dates[dates.length - 1];
}
function assetById(dataset: MultiAssetDataset, assetId: string) {
  return dataset.assets.find(asset => asset.assetId === assetId) ?? null;
}
function catalogItem(catalog: AssetUniverseItem[], assetId: string): AssetUniverseItem | null {
  return catalog.find(asset => asset.assetId === assetId) ?? null;
}
function instrumentType(catalog: AssetUniverseItem[], assetId: string): 'ETF_ETC' | 'MUTUAL_FUND' {
  return catalogItem(catalog, assetId)?.instrumentType ?? 'ETF_ETC';
}
function closeOnOrBefore(dataset: MultiAssetDataset, assetId: string, date: string): number | null {
  const asset = assetById(dataset, assetId);
  if (!asset) return null;
  const bar = [...asset.bars].reverse().find(item => isoDate(item.timestamp) <= date);
  return bar && bar.close > 0 ? bar.close : null;
}
function nextBarAfter(dataset: MultiAssetDataset, assetId: string, date: string) {
  const asset = assetById(dataset, assetId);
  if (!asset) return null;
  return asset.bars.find(item => isoDate(item.timestamp) > date) ?? null;
}
function executionBarOnOrAfter(dataset: MultiAssetDataset, assetId: string, date: string) {
  const asset = assetById(dataset, assetId);
  if (!asset) return null;
  return asset.bars.find(item => isoDate(item.timestamp) >= date) ?? null;
}
function addMonths(date: string, months: number): string {
  const d = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
function tradingDates(dataset: MultiAssetDataset, startDate: string, endDate: string): string[] {
  return [...new Set(dataset.assets.flatMap(asset => asset.bars.map(bar => isoDate(bar.timestamp))))]
    .filter(date => date >= startDate && date <= endDate)
    .sort();
}
function weekKey(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}
function requestedDecisionDates(
  dataset: MultiAssetDataset,
  startDate: string,
  endDate: string,
  frequency: DynamicReplayFrequency,
  explicitDecisionDates?: readonly string[]
): string[] {
  if (explicitDecisionDates?.length) {
    const normalized = [...new Set(explicitDecisionDates.map(date => String(date).slice(0, 10)))]
      .filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= startDate && date < endDate)
      .sort();
    if (!normalized.length) throw new Error('REPLAY_EXPLICIT_DECISION_DATES_EMPTY_AFTER_NORMALIZATION');
    return normalized;
  }
  if (frequency === 'DAILY') return tradingDates(dataset, startDate, endDate).filter(date => date < endDate);
  if (frequency === 'WEEKLY') {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const date of tradingDates(dataset, startDate, endDate)) {
      if (date >= endDate) continue;
      const key = weekKey(date);
      if (!seen.has(key)) { seen.add(key); out.push(date); }
    }
    return out;
  }
  const step = frequency === 'MONTHLY' ? 1 : 3;
  const out = [startDate];
  let cursor = addMonths(startDate, step);
  while (cursor < endDate) {
    out.push(cursor);
    cursor = addMonths(cursor, step);
  }
  return [...new Set(out)];
}

function buildHistoricalFullScan(input: {
  dataset: MultiAssetDataset;
  catalog: AssetUniverseItem[];
  date: string;
  minimumBars: number;
}): AssetUniverseScanResult {
  const candidates: AssetScanCandidate[] = [];
  const acceptedAssets: MultiAssetDataset['assets'] = [];
  for (const full of input.dataset.assets) {
    const item = catalogItem(input.catalog, full.assetId);
    if (!item) continue;
    const bars = full.bars.filter(bar => isoDate(bar.timestamp) <= input.date);
    if (bars.length < input.minimumBars) continue;
    const prices = bars.map(bar => bar.close).filter(price => Number.isFinite(price) && price > 0);
    if (prices.length < input.minimumBars) continue;
    const m20 = pctReturn(prices, 20);
    const m60 = pctReturn(prices, 60);
    const m120 = pctReturn(prices, 120);
    const vol = annualizedVolatility(prices, 60);
    const dd = maxDrawdown(prices, 252);
    const truncated = { ...full, bars };
    acceptedAssets.push(truncated);
    candidates.push({
      asset: item,
      status: 'ACCEPTED',
      bars: bars.length,
      asOfDate: isoDate(bars.at(-1)!.timestamp),
      lastClose: prices.at(-1) ?? null,
      momentum20Pct: m20,
      momentum60Pct: m60,
      momentum120Pct: m120,
      annualizedVolatilityPct: vol,
      maxDrawdownPct: dd,
      score: scoreCandidate(m20, m60, m120, vol, dd, Boolean(item.defensive))
    });
  }
  const acceptedDataset: MultiAssetDataset = { ...input.dataset, assets: acceptedAssets };
  return {
    scanned: candidates.length,
    accepted: candidates.length,
    rejected: 0,
    selected: candidates,
    candidates,
    dataset: acceptedDataset,
    acceptedDataset,
    rejectionCounts: {}
  };
}
function holdingValue(dataset: MultiAssetDataset, holding: Holding, date: string): number {
  const price = closeOnOrBefore(dataset, holding.assetId, date);
  return price == null ? 0 : holding.units * price;
}
function portfolioValue(dataset: MultiAssetDataset, holdings: Map<string, Holding>, cashEur: number, date: string): { equityEur: number; investedEur: number } {
  const investedEur = [...holdings.values()].reduce((sum, holding) => sum + holdingValue(dataset, holding, date), 0);
  return { equityEur: cashEur + investedEur, investedEur };
}
function pathMaxDrawdown(path: DynamicReplayEquityPoint[]): number {
  let peak = 0;
  let max = 0;
  for (const point of path) {
    const value = point.cashFlowAdjustedEquityEur ?? point.equityEur;
    peak = Math.max(peak, value);
    if (peak > 0) max = Math.max(max, (peak - value) / peak * 100);
  }
  return max;
}
function addLot(holding: Holding, units: number, costEur: number, acquisitionDate: string, fiscalLots?: ReplayFiscalLot[]): void {
  if (!(units > 0)) return;
  holding.lots.push({ units, costEur: Math.max(0, costEur), acquisitionDate });
  holding.lots.sort((a, b) => a.acquisitionDate.localeCompare(b.acquisitionDate));
  const fiscal = fiscalLots ?? [{ units, costEur: Math.max(0, costEur), acquisitionDate }];
  const assignedFiscalUnits = fiscal.reduce((sum, lot) => sum + lot.units, 0);
  if (Math.abs(assignedFiscalUnits - units) > Math.max(1e-9, units * 1e-12)) throw new Error('REPLAY_FISCAL_BUY_UNITS_MISMATCH');
  holding.fiscalLots.push(...fiscal.filter(lot => lot.units > 0));
  holding.fiscalLots.sort((a, b) => a.acquisitionDate.localeCompare(b.acquisitionDate));
}
function consumeLots(holding: Holding, unitsToSell: number): { costEur: number; fiscalConsumed: ReplayFiscalLot[] } {
  let remaining = Math.max(0, unitsToSell);
  const next: ReplayLot[] = [];
  for (const lot of holding.lots) {
    if (remaining <= 1e-12) { next.push(lot); continue; }
    const used = Math.min(remaining, lot.units);
    const unitsLeft = lot.units - used;
    if (unitsLeft > 1e-12) next.push({ ...lot, units: unitsLeft, costEur: lot.costEur * (unitsLeft / lot.units) });
    remaining -= used;
  }
  holding.lots = next;
  const fiscal = consumeReplayFiscalLots(holding.fiscalLots, unitsToSell);
  holding.fiscalLots = fiscal.remaining;
  return { costEur: fiscal.costEur, fiscalConsumed: fiscal.consumed };
}
function seedInitialPortfolio(input: {
  dataset: MultiAssetDataset;
  catalog: AssetUniverseItem[];
  startDate: string;
  initialCapitalEur: number;
  initialPortfolio?: DynamicReplayInitialPortfolio;
}): { holdings: Map<string, Holding>; cashEur: number; signals: DynamicReplaySignal[] } {
  const holdings = new Map<string, Holding>();
  if (!input.initialPortfolio) return { holdings, cashEur: input.initialCapitalEur, signals: [] };

  const normalized = input.initialPortfolio.allocations
    .map(row => ({ assetId: String(row.assetId || '').trim(), amountEur: Math.max(0, Number(row.amountEur) || 0) }))
    .filter(row => row.assetId && row.amountEur > 0);
  const cashEur = Math.max(0, Number(input.initialPortfolio.cashEur) || 0);
  const specifiedCapital = cashEur + normalized.reduce((sum, row) => sum + row.amountEur, 0);
  if (Math.abs(specifiedCapital - input.initialCapitalEur) > 0.02) {
    throw new Error(`La cartera inicial suma ${specifiedCapital.toFixed(2)} € y no coincide con el capital inicial ${input.initialCapitalEur.toFixed(2)} €.`);
  }

  const signals: DynamicReplaySignal[] = [];
  for (const row of normalized) {
    const item = catalogItem(input.catalog, row.assetId);
    if (!item) throw new Error(`La posición inicial ${row.assetId} no pertenece al universo disponible del replay.`);
    const price = closeOnOrBefore(input.dataset, row.assetId, input.startDate);
    if (!(price != null && price > 0)) throw new Error(`No hay precio REAL para iniciar ${item.ticker} en ${input.startDate}.`);
    const units = row.amountEur / price;
    const holding: Holding = {
      assetId: row.assetId,
      ticker: item.ticker,
      instrumentType: instrumentType(input.catalog, row.assetId),
      units,
      lots: [], fiscalLots: [],
      initialStateFractional: true
    };
    addLot(holding, units, row.amountEur, input.startDate);
    holdings.set(row.assetId, holding);
    signals.push({
      id: `${input.startDate}_${row.assetId}_INITIAL`, signalDate: input.startDate, executionDate: input.startDate,
      assetId: row.assetId, ticker: item.ticker, action: 'BUY', targetWeight: input.initialCapitalEur > 0 ? row.amountEur / input.initialCapitalEur : 0,
      currentWeight: 0, recommendedAmountEur: row.amountEur,
      consensusScore: null, favorableVotes: null, unfavorableVotes: null, structuralDowntrend: false, buyTheDipCandidate: false,
      timingState: null, timingSetup: null, timingScore: null, suggestedInitialFraction: null,
      isInitialAllocation: true, executed: true, unitsDelta: units, notionalEur: row.amountEur, feeEur: 0,
      realizedGainEur: 0, estimatedTaxEur: 0, taxDeferredTransferEur: 0, executionPriceEur: price,
      reason: 'Posición de partida definida por el usuario. Es estado inicial del replay, no una compra decidida por Custodia.'
    });
  }
  return { holdings, cashEur, signals };
}
// The exact fraction already used by the engine's fiscal transfer logic.
function replayTaxablePositiveGain(gainEur: number, grossEur: number, deferredEur: number): number {
  return Math.max(0, gainEur) * (grossEur > 0 ? Math.max(0, (grossEur - deferredEur) / grossEur) : 1);
}
function taxForPositiveGain(gainEur: number, executionDate: string, settings: SpanishTaxSettings, positiveGainByYear: Map<string, number>): number {
  const positive = Math.max(0, gainEur);
  if (positive <= 1e-9) return 0;
  const year = executionDate.slice(0, 4);
  const priorSimulatedGain = positiveGainByYear.get(year) ?? 0;
  // Confirmed runs use one shared, per-year savings-income ledger.
  // The standalone core retains its previous gain-only fallback when
  // no wrapper cash context exists.
  const cashContext = settings.contextConfirmed ? activeReplayCashContextSnapshot() : null;
  if (cashContext) {
    if (cashContext.phase !== 'ENGINE' || executionDate < cashContext.currentDate) {
      throw new Error('REPLAY_FISCAL_EVENT_OUT_OF_ORDER');
    }
    setActiveReplayCashDate(executionDate);
  }
  const simulatedIncomeBefore = cashContext ? activeReplaySavingsIncomeBeforeCurrentYear() : priorSimulatedGain;
  const scopedSettings = settings.contextConfirmed
    ? { ...settings, priorSavingsTaxableBaseEur: settings.priorSavingsTaxableBaseEur + simulatedIncomeBefore }
    : settings;
  const estimate = estimateSpanishTaxOnRealizedGain(positive, scopedSettings, false);
  // Subsequent interest and gains see the taxable gain exactly once.
  if (cashContext) recordActiveReplayRealizedGain(positive);
  else positiveGainByYear.set(year, priorSimulatedGain + positive);
  return estimate.estimatedTaxEur;
}
function historicalCashOnlyDecision(scan: AssetUniverseScanResult, capitalEur: number, riskProfile: InvestorRiskProfile, horizonYears: InvestmentHorizonYears): InvestmentDecisionResult {
  const asOfDate = scan.candidates.map(candidate => candidate.asOfDate).filter(Boolean).sort().at(-1) ?? latestDatasetDate(scan.acceptedDataset);
  const recommendedMethod: InvestmentDecisionResult['recommendedMethod'] = riskProfile === 'LOW' ? 'INVERSE_VOLATILITY' : riskProfile === 'MEDIUM' ? 'RISK_PARITY_ERC' : 'RELATIVE_MOMENTUM';
  return {
    generatedAt: `${asOfDate}T23:59:59.000Z`, asOfDate, dataAgeDays: 0, currency: 'EUR', capitalEur, riskProfile, horizonYears,
    marketRegime: 'UNKNOWN', regimeTrendPct: null, regimeVolatilityPct: null, confidence: 'MEDIUM', confidenceScore: 70,
    recommendedMethod, cashWeight: 1, cashAmountEur: capitalEur, assets: [],
    portfolioDatasetFingerprint: `HISTORICAL_CASH_ONLY:${asOfDate}`, evidence: 'REAL_ONLY',
    warnings: ['Ningún candidato histórico supera simultáneamente cash + consenso BUY.'],
    summary: 'Mantener el capital en efectivo.', methodology: ['Gate histórico REAL + cash + consenso.']
  };
}
function basisOf(holding: Holding): number { return holding.lots.reduce((sum, lot) => sum + lot.costEur, 0); }
function fundCategory(item: AssetUniverseItem): FundPosition['category'] {
  return item.category === 'GLOBAL_EQUITY' ? 'GLOBAL_EQUITY' : item.category === 'EMERGING_EQUITY' ? 'EMERGING_EQUITY' : 'OTHER';
}
function buildSimulatedPortfolio(input: {
  holdings: Map<string, Holding>;
  cashEur: number;
  dataset: MultiAssetDataset;
  catalog: AssetUniverseItem[];
  date: string;
}): { portfolio: UserPortfolioState; fundMarketValues: Record<string, number> } {
  const listed: UserPortfolioState['holdings'] = [];
  const funds: FundPosition[] = [];
  const fundMarketValues: Record<string, number> = {};
  for (const holding of input.holdings.values()) {
    const item = catalogItem(input.catalog, holding.assetId);
    if (!item) continue;
    const value = holdingValue(input.dataset, holding, input.date);
    if (holding.instrumentType === 'MUTUAL_FUND') {
      const isin = item.isin ?? item.ticker;
      funds.push({
        id: holding.assetId,
        isin,
        name: item.name,
        category: fundCategory(item),
        investedEur: basisOf(holding),
        acquisitionDate: holding.lots[0]?.acquisitionDate ?? input.date,
        currentValueEur: value,
        units: holding.units,
        transferable: true,
        broker: 'MyInvestor'
      });
      fundMarketValues[holding.assetId] = value;
    } else {
      listed.push({ ticker: item.ticker, shares: holding.units });
    }
  }
  return {
    portfolio: {
      cashEur: Math.max(0, input.cashEur), holdings: listed, funds,
      stagedCapitalPlan: { availableEur: 0, horizonMonths: 12, preferredMode: 'MONTHLY' },
      portfolioDataVersion: 2,
      updatedAt: `${input.date}T23:59:59.000Z`
    },
    fundMarketValues
  };
}
function buildHistoricalHealthMap(input: {
  holdings: Map<string, Holding>;
  scan: AssetUniverseScanResult;
  dataset: MultiAssetDataset;
  catalog: AssetUniverseItem[];
  date: string;
  cashBenchmarkAnnualPct: number;
  stateByAsset: Map<string, ReplayPositionHealthState>;
}): Record<string, PortfolioPositionHealthSnapshot> {
  const out: Record<string, PortfolioPositionHealthSnapshot> = {};
  const activeIds = new Set(input.holdings.keys());
  for (const assetId of [...input.stateByAsset.keys()]) if (!activeIds.has(assetId)) input.stateByAsset.delete(assetId);
  for (const holding of input.holdings.values()) {
    const item = catalogItem(input.catalog, holding.assetId);
    const candidate = input.scan.candidates.find(row => row.asset.assetId === holding.assetId);
    if (!item || !candidate) continue;
    const assessment = StrategyConsensusEngine.assess(input.scan, holding.assetId, input.cashBenchmarkAnnualPct);
    const cash = assessAgainstCashBenchmark({ momentum120Pct: candidate.momentum120Pct, benchmarkAnnualPct: input.cashBenchmarkAnnualPct, notionalEur: 0, estimatedFeeEur: 0 });
    const price = closeOnOrBefore(input.dataset, holding.assetId, input.date);
    const currentValueEur = price == null ? null : price * holding.units;
    const basisEur = basisOf(holding);
    const currentReturnPct = currentValueEur != null && basisEur > 0 ? (currentValueEur / basisEur - 1) * 100 : null;
    const previous = input.stateByAsset.get(holding.assetId);
    const mfePct = currentReturnPct == null ? previous?.mfePct ?? 0 : Math.max(previous?.mfePct ?? 0, currentReturnPct, 0);
    input.stateByAsset.set(holding.assetId, { mfePct });
    const context: PositionHealthContext = {
      category: item.category,
      isDiversifiedCore: isDiversifiedCoreCategory(item.category),
      currentReturnPct,
      mfePct,
      givebackFromMfePctPoints: currentReturnPct == null ? null : Math.max(0, mfePct - currentReturnPct),
      deteriorationStreakSessions: assessDeteriorationStreak(input.scan, holding.assetId, input.cashBenchmarkAnnualPct),
      momentum20Pct: candidate.momentum20Pct
    };
    const classification = classifyPositionHealth(assessment, cash.excessVsCashPctPoints, context);
    const trendProtectionV1 = assessment
      ? classifyTrendProtectionV1(assessment, {
          currentReturnPct: context.currentReturnPct ?? null,
          mfePct: context.mfePct ?? null,
          givebackFromMfePctPoints: context.givebackFromMfePctPoints ?? null,
          isDiversifiedCore: context.isDiversifiedCore ?? false
        })
      : null;
    const snapshot: PortfolioPositionHealthSnapshot = {
      key: holding.instrumentType === 'MUTUAL_FUND' ? holding.assetId : item.ticker.toUpperCase(),
      label: item.name,
      tickerOrIsin: holding.instrumentType === 'MUTUAL_FUND' ? (item.isin ?? item.ticker) : item.ticker,
      action: classification.action,
      reason: classification.reason,
      source: 'UNIVERSE_SCAN',
      currency: 'EUR',
      currentUnitPrice: price,
      currentValueEur,
      consensusScore: assessment?.consensusScore ?? null,
      favorableVotes: assessment?.favorableVotes ?? null,
      unfavorableVotes: assessment?.unfavorableVotes ?? null,
      structuralDowntrend: assessment?.structuralDowntrend ?? null,
      excessVsCashPctPoints: cash.excessVsCashPctPoints,
      suggestedReductionPct: classification.suggestedReductionPct,
      category: context.category,
      isDiversifiedCore: context.isDiversifiedCore,
      currentReturnPct: context.currentReturnPct,
      mfePct,
      givebackFromMfePctPoints: context.givebackFromMfePctPoints,
      deteriorationStreakSessions: context.deteriorationStreakSessions,
      momentum20Pct: context.momentum20Pct,
      trendProtectionV1
    };
    out[snapshot.key] = snapshot;
    out[snapshot.tickerOrIsin.toUpperCase()] = snapshot;
    out[holding.assetId] = snapshot;
  }
  return out;
}
function healthAuditFields(snapshot: PortfolioPositionHealthSnapshot | undefined) {
  const trend = snapshot?.trendProtectionV1;
  return {
    positionCurrentReturnPct: snapshot?.currentReturnPct ?? null,
    positionMfePct: snapshot?.mfePct ?? null,
    positionGivebackFromMfePctPoints: snapshot?.givebackFromMfePctPoints ?? null,
    positionDeteriorationStreakSessions: snapshot?.deteriorationStreakSessions ?? null,
    positionIsDiversifiedCore: snapshot?.isDiversifiedCore ?? null,
    trendProtectionV1Action: trend?.action ?? null,
    trendProtectionV1SuggestedReductionPct: trend?.suggestedReductionPct ?? null,
    trendProtectionV1WinnerProtectionArmed: trend?.winnerProtectionArmed ?? null,
    trendProtectionV1LoserFailureArmed: trend?.loserFailureArmed ?? null,
    trendProtectionV1Reason: trend?.reason ?? null
  };
}
function trendAuditFields(assessment: StrategyConsensusAssessment | null) {
  const trend = assessment?.trendStructure;
  return {
    trendStructureState: trend?.state ?? null,
    trendSlope20AnnualizedPct: trend?.regressionSlope20AnnualizedPct ?? null,
    trendSlope60AnnualizedPct: trend?.regressionSlope60AnnualizedPct ?? null,
    trendSlopeAccelerationPctPoints: trend?.slopeAcceleration20vs60PctPoints ?? null,
    trendSma20SlopeAnnualizedPct: trend?.sma20Slope20AnnualizedPct ?? null,
    trendBreakdown20: trend?.breakdown20 ?? null
  };
}
function findHoldingForPosition(position: PortfolioPositionDecision, holdings: Map<string, Holding>, catalog: AssetUniverseItem[]): Holding | null {
  for (const holding of holdings.values()) {
    const item = catalogItem(catalog, holding.assetId);
    if (!item) continue;
    if (position.id === holding.assetId || position.id.toUpperCase() === item.ticker.toUpperCase() || position.id.toUpperCase() === (item.isin ?? '').toUpperCase()) return holding;
  }
  return null;
}
function orderEconomicallyExecutable(notionalEur: number, totalCapitalEur: number): boolean {
  if (!(notionalEur > 0)) return false;
  const policy = executionPolicyForCapital(totalCapitalEur);
  if (notionalEur < policy.minimumOrderNotionalEur - 1e-9) return false;
  const fee = brokerCommission(notionalEur);
  return fee / notionalEur * 100 <= policy.maximumOrderFeeDragPct + 1e-9;
}
function alignAppliedFlowsToTradingDates(flows: readonly DynamicReplayAppliedCashFlow[], dates: readonly string[]): Map<string, DynamicReplayAppliedCashFlow[]> {
  const out = new Map<string, DynamicReplayAppliedCashFlow[]>();
  for (const flow of flows) {
    const pathDate = dates.find(date => date >= flow.appliedDate) ?? dates.at(-1);
    if (!pathDate) continue;
    out.set(pathDate, [...(out.get(pathDate) ?? []), flow]);
  }
  return out;
}
function buildDailyEquityPath(input: {
  dataset: MultiAssetDataset;
  signals: DynamicReplaySignal[];
  initialCapitalEur: number;
  cashBenchmarkAnnualPct: number;
  startDate: string;
  endDate: string;
  decisionStates: DecisionState[];
  appliedExternalCashFlows?: DynamicReplayAppliedCashFlow[];
  preserveEarlyFlowDates?: boolean;
  markPreDecisionAccounting?: boolean;
}): DynamicReplayEquityPoint[] {
  const dates = tradingDates(input.dataset, input.startDate, input.endDate);
  if (!dates.length) return [];
  beginIndependentReplayCashPath(input.startDate);
  const flows = input.appliedExternalCashFlows ?? [];
  const flowsByDate = alignAppliedFlowsToTradingDates(flows, dates);
  const independentBenchmark = flows.length
    ? projectIndependentReplayCashBenchmark({ initialCapitalEur: input.initialCapitalEur, annualPct: input.cashBenchmarkAnnualPct, startDate: input.startDate, appliedFlows: flows, dates })
    : null;
  const barsByAssetDate = new Map<string, Map<string, number>>();
  for (const asset of input.dataset.assets) barsByAssetDate.set(asset.assetId, new Map(asset.bars.map(bar => [isoDate(bar.timestamp), bar.close])));
  const lastPrice = new Map<string, number>();
  const holdings = new Map<string, number>();
  const signalsByDate = new Map<string, DynamicReplaySignal[]>();
  const firstTradingDate=dates[0], tradingDateSet=new Set(dates);
  // A seeded allocation may exist before the first actual market session.
  // The engine has already used the last observed close on/before that date.
  // Seed the observation cache from real prior bars, never from a future one.
  for(const asset of input.dataset.assets){
    const previous=asset.bars.filter(bar=>isoDate(bar.timestamp)<firstTradingDate).at(-1);
    if(previous&&Number.isFinite(previous.close)&&previous.close>0)lastPrice.set(asset.assetId,previous.close);
  }
  const initialBeforeMarket:DynamicReplaySignal[]=[];
  for (const signal of input.signals.filter(signal => signal.executed && signal.executionDate)) {
    const date = signal.executionDate!;
    if(date<firstTradingDate){
      if(!signal.isInitialAllocation||date!==input.startDate||signal.unitsDelta<=0||signal.feeEur!==0)
        throw Error('REPLAY_PATH_EXECUTION_BEFORE_FIRST_MARKET_SESSION');
      initialBeforeMarket.push(signal);
      continue;
    }
    if(!tradingDateSet.has(date))throw Error('REPLAY_PATH_EXECUTION_WITHOUT_MARKET_SESSION');
    signalsByDate.set(date, [...(signalsByDate.get(date) ?? []), signal]);
  }
  const states = [...input.decisionStates].sort((a, b) => a.date.localeCompare(b.date));
  let stateIndex = 0;
  const preDecisionAccounting = input.preserveEarlyFlowDates || input.markPreDecisionAccounting;
  let regime = preDecisionAccounting ? 'UNKNOWN' : states[0]?.regime ?? 'UNKNOWN';
  let method = preDecisionAccounting ? 'N/D' : states[0]?.method ?? 'N/D';
  let cashEur = input.initialCapitalEur;
  // Book the initial state at the accounting start, BEFORE interest accrues.
  // These are allocations, not additional orders and not external flows.
  for(const signal of initialBeforeMarket){
    if(holdings.has(signal.assetId)||!Number.isFinite(signal.notionalEur)||signal.notionalEur<=0||
      !Number.isFinite(signal.unitsDelta)||!lastPrice.has(signal.assetId))throw Error('REPLAY_PATH_INVALID_INITIAL_ALLOCATION');
    cashEur-=signal.notionalEur;
    holdings.set(signal.assetId,signal.unitsDelta);
  }
  if(cashEur<-.00002)throw Error('REPLAY_PATH_INITIAL_ALLOCATIONS_EXCEED_CAPITAL');
  cashEur=Math.max(0,cashEur);
  let lastCashDate = input.startDate;
  let previousEquityEur: number | null = null;
  let cashFlowAdjustedEquityEur = input.initialCapitalEur;
  let cumulativeNetExternalCashFlowEur = 0;
  const path: DynamicReplayEquityPoint[] = [];

  for (const date of dates) {
    const advancePathCash = (target: string) => {
      if (target > lastCashDate) {
        cashEur = accrueRemuneratedCash(cashEur, input.cashBenchmarkAnnualPct, lastCashDate, target).cashEur;
        lastCashDate = target;
      }
    };
    const dayFlows = flowsByDate.get(date) ?? [];
    const externalCashFlowEur = dayFlows.reduce((sum, flow) => sum + flow.amountEur, 0);
    if (input.preserveEarlyFlowDates) {
      // Keep valuation points on market sessions. For cash, respect actual
      // external event dates between those sessions, in chronological order.
      for (const flow of dayFlows) {
        const flowDate = flow.appliedDate < lastCashDate ? lastCashDate : flow.appliedDate;
        advancePathCash(flowDate);
        if (flow.amountEur < 0 && cashEur + flow.amountEur < -0.01) throw new Error(`REPLAY_EXTERNAL_WITHDRAWAL_EXCEEDS_CASH_PATH:${flowDate}`);
        cashEur = Math.max(0, cashEur + flow.amountEur);
      }
      advancePathCash(date);
    } else {
      advancePathCash(date);
      if (externalCashFlowEur < 0 && cashEur + externalCashFlowEur < -0.01) throw new Error(`REPLAY_EXTERNAL_WITHDRAWAL_EXCEEDS_CASH_PATH:${date}`);
      cashEur = Math.max(0, cashEur + externalCashFlowEur);
    }
    cumulativeNetExternalCashFlowEur += externalCashFlowEur;

    while (stateIndex < states.length && states[stateIndex].date <= date) {
      regime = states[stateIndex].regime;
      method = states[stateIndex].method;
      stateIndex++;
    }
    for (const asset of input.dataset.assets) {
      const price = barsByAssetDate.get(asset.assetId)?.get(date);
      if (price != null && price > 0) lastPrice.set(asset.assetId, price);
    }
    const daySignals = [...(signalsByDate.get(date) ?? [])].sort((a, b) => {
      const rank = (s: DynamicReplaySignal) => s.action === 'REDUCE' || s.action === 'EXIT' ? 0 : 1;
      return rank(a) - rank(b);
    });
    for (const signal of daySignals) {
      if (signal.unitsDelta < 0) {
        cashEur += Math.max(0, signal.notionalEur - signal.feeEur - signal.estimatedTaxEur);
        // Keep the booked engine tax, but subsequent daily interest must
        // include this path's taxable realized gains (not deferred amounts).
        if (activeReplayCashTaxSettings()?.contextConfirmed) {
          setActiveReplayCashDate(date);
          const taxableGain = replayTaxablePositiveGain(signal.realizedGainEur, signal.notionalEur, signal.taxDeferredTransferEur);
          if (taxableGain > 1e-9) recordActiveReplayRealizedGain(taxableGain);
        }
      }
      else if (signal.unitsDelta > 0) cashEur = Math.max(0, cashEur - signal.notionalEur - signal.feeEur);
      const units = Math.max(0, (holdings.get(signal.assetId) ?? 0) + signal.unitsDelta);
      if (units <= 1e-12) holdings.delete(signal.assetId); else holdings.set(signal.assetId, units);
    }
    let investedEur = 0;
    for (const [assetId, units] of holdings) {
      const price=lastPrice.get(assetId);
      if(price==null||!Number.isFinite(price)||price<=0)throw Error('REPLAY_PATH_MARKET_VALUATION_MISSING:'+assetId);
      investedEur += units * price;
    }
    const equityEur = cashEur + investedEur;
    if (flows.length) {
      if (previousEquityEur == null) {
        const base = Math.max(1e-9, input.initialCapitalEur + externalCashFlowEur);
        cashFlowAdjustedEquityEur = input.initialCapitalEur * equityEur / base;
      } else {
        const capitalAtRisk = previousEquityEur + externalCashFlowEur;
        if (capitalAtRisk > 1e-9) cashFlowAdjustedEquityEur *= equityEur / capitalAtRisk;
      }
    } else {
      cashFlowAdjustedEquityEur = equityEur;
    }
    previousEquityEur = equityEur;
    const cashBenchmarkEur = flows.length
      ? independentBenchmark!.get(date)!
      : (date <= input.startDate ? input.initialCapitalEur : allCashBenchmark(input.initialCapitalEur, input.cashBenchmarkAnnualPct, input.startDate, date).finalEur);
    path.push({
      date,
      equityEur,
      cashEur,
      investedEur,
      cashBenchmarkEur,
      regime,
      method,
      externalCashFlowEur,
      cumulativeNetExternalCashFlowEur,
      cashFlowAdjustedEquityEur
    });
  }
  return path;
}
function buildDeploymentHorizons(input: {
  path: DynamicReplayEquityPoint[];
  signals: DynamicReplaySignal[];
  initialCapitalEur: number;
}): DynamicReplayDeploymentHorizon[] {
  return DEPLOYMENT_SESSIONS.map(sessionsFromStart => {
    const point = input.path[sessionsFromStart] ?? null;
    if (!point) {
      return {
        sessionsFromStart,
        date: null,
        netCommittedEur: null,
        netCommittedPctOfInitialCapital: null,
        investedMarketValueEur: null,
        investedPctOfEquity: null
      };
    }
    let netCommittedEur = 0;
    for (const signal of input.signals) {
      if (!signal.executed || !signal.executionDate || signal.executionDate > point.date) continue;
      if (signal.unitsDelta > 0) netCommittedEur += signal.notionalEur + signal.feeEur;
      else if (signal.unitsDelta < 0) netCommittedEur -= Math.max(0, signal.notionalEur - signal.feeEur - signal.estimatedTaxEur);
    }
    netCommittedEur = Math.max(0, netCommittedEur);
    return {
      sessionsFromStart,
      date: point.date,
      netCommittedEur,
      netCommittedPctOfInitialCapital: input.initialCapitalEur > 0 ? netCommittedEur / input.initialCapitalEur * 100 : null,
      investedMarketValueEur: point.investedEur,
      investedPctOfEquity: point.equityEur > 0 ? point.investedEur / point.equityEur * 100 : null
    };
  });
}
function timingCounts(signals: DynamicReplaySignal[]): DynamicReplayTimingStateCounts {
  const counts: DynamicReplayTimingStateCounts = { WAIT: 0, ENTRY_READY: 0, ENTRY_STRONG: 0 };
  for (const signal of signals) if (!signal.isInitialAllocation && signal.timingState) counts[signal.timingState] += 1;
  return counts;
}
function trendProtectionCounts(signals: DynamicReplaySignal[]): DynamicReplayTrendProtectionV1Counts {
  const counts: DynamicReplayTrendProtectionV1Counts = {
    HOLD: 0,
    WATCH: 0,
    REDUCE: 0,
    EXIT: 0,
    winnerProtectionArmed: 0,
    loserFailureArmed: 0,
    earlierProtectionCandidates: 0
  };
  for (const signal of signals) {
    if (signal.isInitialAllocation) continue;
    const action = signal.trendProtectionV1Action;
    if (action) counts[action] += 1;
    if (signal.trendProtectionV1WinnerProtectionArmed) counts.winnerProtectionArmed += 1;
    if (signal.trendProtectionV1LoserFailureArmed) counts.loserFailureArmed += 1;
    if ((action === 'REDUCE' || action === 'EXIT') && signal.action !== 'REDUCE' && signal.action !== 'EXIT') counts.earlierProtectionCandidates += 1;
  }
  return counts;
}

export class DynamicHistoricalReplayEngine {
  static run(input: {
    dataset: MultiAssetDataset;
    catalog: AssetUniverseItem[];
    startDate: string;
    frequency?: DynamicReplayFrequency;
    initialCapitalEur: number;
    riskProfile: InvestorRiskProfile;
    horizonYears: InvestmentHorizonYears;
    cashBenchmarkAnnualPct?: number;
    minimumBars?: number;
    taxSettings?: SpanishTaxSettings;
    simulationMode?: DynamicReplaySimulationMode;
    initialPortfolio?: DynamicReplayInitialPortfolio;
    externalCashFlows?: DynamicReplayExternalCashFlow[];
    /** Research-only explicit decision calendar. Omitted in product/default replay. */
    explicitDecisionDates?: string[];
    /** Research-only direct asset selector. Omitted in product/default replay. */
    researchDirectSelector?: DynamicReplayResearchDirectSelector;
    /** Opt-in passive research execution, prohibited in the normal engine. */
    researchStaticBuyHold?: DynamicReplayResearchStaticBuyHold;
    /** Research-only: annotates existing signal rows; no changes to orders or wealth. */
    researchDecisionReachTrace?: boolean;
    /** In-process audit only; omitted by all production callers. */
    researchCashBookCapture?: ReplayCashBookCapture;
    /** Opt-in actual execution trace. No effect on the simulated economics. */
    captureRotationExecutionAudit?: boolean;
  }, researchEvaluate?: typeof PortfolioDecisionEngine.evaluate): DynamicHistoricalReplayResult {
    const evaluate = researchEvaluate ?? PortfolioDecisionEngine.evaluate.bind(PortfolioDecisionEngine);
    if (!(input.initialCapitalEur > 0)) throw new Error('El capital del replay dinámico debe ser > 0.');
    const frequency = input.frequency ?? 'MONTHLY';
    const minimumBars = input.minimumBars ?? 252;
    const simulationMode = input.simulationMode ?? 'CUSTODIA_ENGINE';
    if (input.captureRotationExecutionAudit && (simulationMode !== 'CUSTODIA_ENGINE' || input.researchDirectSelector)) {
      throw new Error('REPLAY_ROTATION_AUDIT_REQUIRES_CANONICAL_EXECUTION');
    }
    if (input.researchDirectSelector && simulationMode !== 'CUSTODIA_ENGINE') {
      throw new Error('REPLAY_DIRECT_SELECTOR_REQUIRES_CUSTODIA_ENGINE');
    }
    if (input.researchDecisionReachTrace && simulationMode !== 'CUSTODIA_ENGINE') {
      throw new Error('REPLAY_REACH_TRACE_REQUIRES_CUSTODIA_ENGINE');
    }
    if (input.researchStaticBuyHold && (simulationMode !== 'HOLD_ONLY' || input.initialPortfolio || input.researchDirectSelector || input.externalCashFlows?.length)) {
      throw new Error('REPLAY_STATIC_BUY_HOLD_REQUIRES_CASH_HOLD_ONLY_WITHOUT_FLOWS');
    }
    const initialPortfolioSource: DynamicReplayInitialPortfolioSource = input.initialPortfolio?.source ?? 'ZERO';
    const cashBenchmarkAnnualPct = Number.isFinite(input.cashBenchmarkAnnualPct) ? Math.max(0, Number(input.cashBenchmarkAnnualPct)) : DEFAULT_CASH_BENCHMARK_ANNUAL_PCT;
    const taxSettings = input.taxSettings ?? DEFAULT_TAX_SETTINGS;
    const endDate = latestDatasetDate(input.dataset);
    if (input.startDate >= endDate) throw new Error('La fecha inicial debe ser anterior al último dato REAL.');
    const normalizedExternalCashFlows = normalizeReplayExternalCashFlows(input.externalCashFlows, input.startDate, endDate);

    const seeded = seedInitialPortfolio({ dataset: input.dataset, catalog: input.catalog, startDate: input.startDate, initialCapitalEur: input.initialCapitalEur, initialPortfolio: input.initialPortfolio });
    const holdings = seeded.holdings;
    const positionHealthStateByAsset = new Map<string, ReplayPositionHealthState>();
    const signals: DynamicReplaySignal[] = [...seeded.signals];
    const events: DynamicReplayEvent[] = [];
    const decisionStates: DecisionState[] = [];
    const positiveGainByYear = new Map<string, number>();
    const appliedExternalCashFlows: DynamicReplayAppliedCashFlow[] = [];
    let nextExternalFlowIndex = 0;
    let cashEur = seeded.cashEur;
    let cashInterestEur = 0;
    let totalFeesEur = 0;
    let totalEstimatedTaxEur = 0;
    let totalTransferredEur = 0;
    let lastCashDate: string | null = null;
    let firstDecisionDate: string | null = null;
    let earlyExternalCashFlowAccounting = false;
    let seededDelayedCashAccounting = false;
    let lastDecisionDate: string | null = null;
    let decisions = 0;

    const cashBook = beginReplayCashBookCapture(input.researchCashBookCapture);
    const applyExternalFlow = (flow: DynamicReplayExternalCashFlow, appliedDate: string) => {
      if (flow.amountEur < 0 && cashEur + flow.amountEur < -0.01) {
        throw new Error(`REPLAY_EXTERNAL_WITHDRAWAL_EXCEEDS_CASH:${flow.date}:${Math.abs(flow.amountEur).toFixed(2)}`);
      }
      cashEur = Math.max(0, cashEur + flow.amountEur);
      appliedExternalCashFlows.push({
        id: String(flow.id),
        scheduledDate: flow.date,
        appliedDate,
        amountEur: flow.amountEur,
        kind: flow.amountEur > 0 ? 'CONTRIBUTION' : 'WITHDRAWAL',
        label: String(flow.label)
      });
    };

    const advanceCashTo = (targetDate: string) => {
      if (!lastCashDate) {
        // The normal from-zero replay starts at the first causal decision.
        // An explicitly dated flow before that decision is already part of
        // the requested accounting period: do not postpone it or start its
        // interest clock at the decision. There are still no earlier orders.
        earlyExternalCashFlowAccounting = normalizedExternalCashFlows.some(flow => flow.date < targetDate);
        // The seeded portfolio (positions and cash) already exists at the
        // requested date, even if causal review is not yet possible. Only
        // start an earlier cash clock when there is actual seeded cash; a
        // zero-cash seed and the ordinary from-zero replay remain unchanged.
        seededDelayedCashAccounting = Boolean(input.initialPortfolio && seeded.cashEur > 0 && targetDate > input.startDate);
        lastCashDate = earlyExternalCashFlowAccounting || seededDelayedCashAccounting ? input.startDate : targetDate;
        cashBook?.record(lastCashDate, 'INITIAL', cashEur);
      }
      while (nextExternalFlowIndex < normalizedExternalCashFlows.length && normalizedExternalCashFlows[nextExternalFlowIndex].date <= targetDate) {
        const flow = normalizedExternalCashFlows[nextExternalFlowIndex];
        const flowDate = flow.date < lastCashDate ? lastCashDate : flow.date;
        if (flowDate > lastCashDate) {
          const accrued = accrueRemuneratedCash(cashEur, cashBenchmarkAnnualPct, lastCashDate, flowDate);
          cashEur = accrued.cashEur;
          cashInterestEur += accrued.interestEur;
          lastCashDate = flowDate;
          cashBook?.record(flowDate, 'ACCRUAL', cashEur);
        }
        applyExternalFlow(flow, flowDate);
        cashBook?.record(flowDate, 'EXTERNAL_FLOW', cashEur);
        nextExternalFlowIndex++;
      }
      if (targetDate > lastCashDate) {
        const accrued = accrueRemuneratedCash(cashEur, cashBenchmarkAnnualPct, lastCashDate, targetDate);
        cashEur = accrued.cashEur;
        cashInterestEur += accrued.interestEur;
        lastCashDate = targetDate;
        cashBook?.record(targetDate, 'ACCRUAL', cashEur);
      }
    };

    if (simulationMode === 'HOLD_ONLY') {
      firstDecisionDate = input.startDate;
      lastCashDate = input.startDate;
      cashBook?.record(lastCashDate, 'INITIAL', cashEur);
      if (input.researchStaticBuyHold) {
        const plan = input.researchStaticBuyHold;
        const assets = Object.entries(plan.targetWeights);
        const sum = assets.reduce((n, [, w]) => n + w, 0);
        if (!assets.length || assets.length > 4 || !assets.every(([id, w]) =>
          Boolean(assetById(input.dataset, id)) && Boolean(catalogItem(input.catalog, id))
          && instrumentType(input.catalog, id) === 'ETF_ETC'
          && Number.isFinite(w) && w > 0 && w <= 1)
          || Math.abs(sum - 1) > 1e-5 || !Number.isFinite(plan.slippagePct)
          || plan.slippagePct < 0 || plan.slippagePct > 1 || plan.liquidateAtEnd !== true) {
          throw new Error('REPLAY_STATIC_BUY_HOLD_INVALID_FROZEN_POLICY');
        }
        const eligible = tradingDates(input.dataset, input.startDate, endDate).filter(date =>
          assets.every(([id]) => assetById(input.dataset, id)?.bars.some(bar =>
            isoDate(bar.timestamp) === date && bar.open > 0 && bar.close > 0)));
        const entryDate = eligible.find(date => date > input.startDate);
        const exitDate = eligible.at(-1);
        const exitSignalDate = eligible.at(-2);
        if (!entryDate || !exitDate || !exitSignalDate || entryDate >= exitDate) {
          throw new Error('REPLAY_STATIC_BUY_HOLD_NO_COMMON_NEXT_OPEN');
        }
        // Every security is purchased at the SAME next common session,
        // never at the signal-date close and never with fractional units.
        advanceCashTo(entryDate);
        const prices: Record<string, number> = {};
        const positions: Record<string, {assetId: string; ticker: string; shares: number}> = {};
        for (const [assetId] of assets) {
          const bar = assetById(input.dataset, assetId)!.bars.find(row => isoDate(row.timestamp) === entryDate)!;
          prices[assetId] = bar.open * (1 + plan.slippagePct / 100);
          positions[assetId] = { assetId, ticker: catalogItem(input.catalog, assetId)!.ticker, shares: 0 };
        }
        const buy = rebalanceCostAware({
          positions, pricesEur: prices, cashEur, targetWeights: plan.targetWeights,
          referenceEquityEur: cashEur, policy: executionPolicyForCapital(input.initialCapitalEur)
        });
        if (buy.orders.length !== assets.length || buy.orders.some(order => order.side !== 'BUY')) {
          throw new Error('REPLAY_STATIC_BUY_HOLD_UNEXECUTABLE_WHOLE_SHARES');
        }
        cashEur = buy.cashEur;
        totalFeesEur += buy.totalCommissionEur;
        for (const order of buy.orders) {
          const holding: Holding = {
            assetId: order.assetId, ticker: order.ticker, instrumentType: 'ETF_ETC',
            units: order.shares, lots: [], fiscalLots: []
          };
          // Acquisition fee belongs to the tax cost basis.
          addLot(holding, order.shares, order.notionalEur + order.commissionEur, entryDate);
          holdings.set(order.assetId, holding);
          signals.push({
            id: input.startDate + '_' + order.assetId + '_STATIC_BUY',
            signalDate: input.startDate, executionDate: entryDate,
            assetId: order.assetId, ticker: order.ticker, action: 'BUY',
            targetWeight: plan.targetWeights[order.assetId], currentWeight: 0,
            recommendedAmountEur: input.initialCapitalEur * plan.targetWeights[order.assetId],
            consensusScore: null, favorableVotes: null, unfavorableVotes: null,
            structuralDowntrend: false, buyTheDipCandidate: false,
            timingState: null, timingSetup: null, timingScore: null,
            suggestedInitialFraction: null,
            executed: true, unitsDelta: order.shares, notionalEur: order.notionalEur,
            feeEur: order.commissionEur, realizedGainEur: 0, estimatedTaxEur: 0,
            taxDeferredTransferEur: 0, executionPriceEur: order.marketPriceEur,
            reason: 'Research-only static portfolio; NEXT_OPEN whole-share buy with broker fees/slippage.'
          });
          events.push({
            id: entryDate + '_' + order.assetId + '_STATIC_BUY', date: entryDate,
            type: 'BUY', ticker: order.ticker, amountEur: order.notionalEur,
            feeEur: order.commissionEur, taxEur: 0, realizedGainEur: 0,
            label: 'Compra inicial causal', detail: 'Cartera pasiva congelada antes de outcomes; no decisión del motor.'
          });
        }
        // Terminal liquidation is a frozen horizon rule. The prior trading
        // session is the sell signal; last common session OPEN is the fill.
        cashBook?.record(entryDate, 'STATIC_BUY', cashEur);
        advanceCashTo(exitDate);
        for (const [assetId] of assets) {
          const holding = holdings.get(assetId)!;
          const bar = assetById(input.dataset, assetId)!.bars.find(row => isoDate(row.timestamp) === exitDate)!;
          const executionPriceEur = bar.open * (1 - plan.slippagePct / 100);
          const notionalEur = holding.units * executionPriceEur;
          const feeEur = brokerCommission(notionalEur);
          const costBasisEur = consumeLots(holding, holding.units).costEur;
          const gainEur = notionalEur - feeEur - costBasisEur;
          const taxEur = taxForPositiveGain(gainEur, exitDate, taxSettings, positiveGainByYear);
          cashEur += notionalEur - feeEur - taxEur;
          totalFeesEur += feeEur;
          totalEstimatedTaxEur += taxEur;
          signals.push({
            id: exitSignalDate + '_' + assetId + '_STATIC_EXIT', signalDate: exitSignalDate,
            executionDate: exitDate, assetId, ticker: holding.ticker, action: 'EXIT',
            targetWeight: 0, currentWeight: 0, recommendedAmountEur: 0,
            consensusScore: null, favorableVotes: null, unfavorableVotes: null,
            structuralDowntrend: false, buyTheDipCandidate: false,
            timingState: null, timingSetup: null, timingScore: null,
            suggestedInitialFraction: null, executed: true, unitsDelta: -holding.units,
            notionalEur, feeEur, realizedGainEur: gainEur,
            estimatedTaxEur: taxEur, taxDeferredTransferEur: 0, executionPriceEur,
            reason: 'Research-only terminal liquidation after previous-session signal; no market-timed exit.'
          });
          events.push({
            id: exitDate + '_' + assetId + '_STATIC_EXIT', date: exitDate,
            type: 'EXIT', ticker: holding.ticker, amountEur: notionalEur,
            feeEur, taxEur, realizedGainEur: gainEur,
            label: 'Liquidación terminal', detail: 'Salida precongelada al cierre del horizonte; NEXT_OPEN.'
          });
          holdings.delete(assetId);
        }
        cashBook?.record(exitDate, 'STATIC_EXIT', cashEur);
        if (cashEur < -0.01 || !Number.isFinite(cashEur)) {
          throw new Error('REPLAY_STATIC_BUY_HOLD_INVALID_TERMINAL_CASH');
        }
        advanceCashTo(endDate);
        decisionStates.push({ date: input.startDate, regime: 'STATIC_RESEARCH', method: 'NEXT_OPEN_BUY_AND_HOLD' });
      } else {
        advanceCashTo(endDate);
      }
      if (!input.researchStaticBuyHold) decisionStates.push({ date: input.startDate, regime: 'HOLD_ONLY', method: 'SIN_MOTOR' });
      cashBook?.record(endDate, 'FINAL', cashEur);
      const finalPortfolio = portfolioValue(input.dataset, holdings, cashEur, endDate);
      const finalValueEur = finalPortfolio.equityEur;
      const performance = cashFlowAdjustedPerformance({ finalValueEur, initialCapitalEur: input.initialCapitalEur, appliedFlows: appliedExternalCashFlows });
      const totalReturnPct = normalizedExternalCashFlows.length ? performance.returnPct : (finalValueEur / input.initialCapitalEur - 1) * 100;
      const allCash = normalizedExternalCashFlows.length
        ? allCashBenchmarkWithAppliedFlows({ initialCapitalEur: input.initialCapitalEur, annualPct: cashBenchmarkAnnualPct, startDate: input.startDate, endDate, appliedFlows: appliedExternalCashFlows })
        : allCashBenchmark(input.initialCapitalEur, cashBenchmarkAnnualPct, input.startDate, endDate);
      const equityPath = buildDailyEquityPath({ dataset: input.dataset, signals, initialCapitalEur: input.initialCapitalEur, cashBenchmarkAnnualPct, startDate: input.startDate, endDate, decisionStates, appliedExternalCashFlows });
      const deploymentHorizons = buildDeploymentHorizons({ path: equityPath, signals, initialCapitalEur: input.initialCapitalEur });
      cashBook?.complete();
      return {
        requestedStartDate: input.startDate,
        startDate: input.startDate,
        endDate,
        frequency,
        initialCapitalEur: input.initialCapitalEur,
        simulationMode,
        initialPortfolioSource,
        externalCashFlowMode: normalizedExternalCashFlows.length ? 'EXPLICIT' : 'NONE',
        appliedExternalCashFlows,
        totalExternalContributionsEur: performance.summary.contributionsEur,
        totalExternalWithdrawalsEur: performance.summary.withdrawalsEur,
        netExternalCashFlowEur: performance.summary.netExternalCashFlowEur,
        cashFlowAdjustedProfitEur: performance.profitEur,
        cashFlowAdjustedReturnPct: performance.returnPct,
        finalValueEur,
        totalReturnPct,
        staticBuyHoldFinalEur: finalValueEur,
        staticBuyHoldReturnPct: totalReturnPct,
        allCashFinalEur: allCash.finalEur,
        allCashReturnPct: allCash.returnPct,
        excessFinalEurVsStatic: 0,
        excessReturnVsStaticPctPoints: 0,
        excessFinalEurVsCash: finalValueEur - allCash.finalEur,
        excessReturnVsCashPctPoints: totalReturnPct - allCash.returnPct,
        decisionPathMaxDrawdownPct: pathMaxDrawdown(equityPath),
        decisions: 0,
        materialSignals: input.researchStaticBuyHold ? signals.length : 0,
        executedBuys: input.researchStaticBuyHold ? signals.filter(x => x.action === 'BUY').length : 0,
        executedAdds: 0,
        executedReductions: 0,
        executedExits: input.researchStaticBuyHold ? signals.filter(x => x.action === 'EXIT').length : 0,
        timingStateCounts: { WAIT: 0, ENTRY_READY: 0, ENTRY_STRONG: 0 },
        trendProtectionV1Counts: { HOLD: 0, WATCH: 0, REDUCE: 0, EXIT: 0, winnerProtectionArmed: 0, loserFailureArmed: 0, earlierProtectionCandidates: 0 },
        deploymentHorizons,
        totalFeesEur,
        totalEstimatedTaxEur,
        totalTransferredEur: 0,
        cashInterestEur,
        taxMethod: taxSettings.contextConfirmed ? 'CONFIGURED_PROGRESSIVE' : 'CONSERVATIVE_MAX_RATE',
        operationalParity: 'HOLD_ONLY_NO_DECISIONS',
        signals,
        events,
        equityPath,
        notes: [
          input.researchStaticBuyHold ? 'RESEARCH-ONLY: compras de títulos enteros NEXT_OPEN, comisión, slippage y liquidación terminal con impuesto conservador. Nunca simular como cartera previa.' : 'Modo MANTENER CARTERA: las posiciones iniciales se valoran a lo largo del periodo sin BUY/ADD/WATCH/REDUCE/EXIT/ROTATE del motor.',
          'El efectivo no invertido conserva exactamente la misma remuneración histórica/configurada y fiscalidad del cash que el replay normal.',
          normalizedExternalCashFlows.length ? `Flujos externos explícitos: ${performance.summary.contributionsEur.toFixed(2)} € aportados y ${performance.summary.withdrawalsEur.toFixed(2)} € retirados. MONTHLY no crea dinero por sí mismo.` : 'No hay flujos externos: MONTHLY sigue siendo sólo frecuencia de revisión.',
          input.researchStaticBuyHold ? 'Se empieza desde efectivo, sin aportaciones y sin recomendación ni rotación del motor. Diferencias fiscales y de coste terminal expresas.' : 'Las posiciones iniciales son estado de partida definido por el usuario; no son recomendaciones ni decisiones de Custodia.',
          'Toda la valoración usa únicamente precios REAL disponibles en el dataset del replay.'
        ]
      };
    }

    const synchronizedBatches = createReplaySynchronizedBatchQueue();
    const rotationExecutionAudit = input.captureRotationExecutionAudit === true ? createReplayRotationExecutionAudit() : null;
    for (const requestedDate of requestedDecisionDates(input.dataset, input.startDate, endDate, frequency, input.explicitDecisionDates)) {
      const fullScan = buildHistoricalFullScan({ dataset: input.dataset, catalog: input.catalog, date: requestedDate, minimumBars });
      if (fullScan.accepted < 1) continue;
      const decisionDate = requestedDate;
      if (decisionDate >= endDate || decisionDate === lastDecisionDate) continue;
      if (lastDecisionDate && decisionDate < lastDecisionDate) continue;

      // Finish only an already validated synchronized batch whose execution
      // date has now been reached. If this decision precedes that date, NAV95
      // still fails closed, before applying any future holdings, tax or cash.
      synchronizedBatches.flushThrough(decisionDate);
      if (lastCashDate && lastCashDate > decisionDate) throw new Error('REPLAY_EXECUTION_DECISION_OVERLAP');
      if (!firstDecisionDate) firstDecisionDate = decisionDate;
      advanceCashTo(decisionDate);

      const current = portfolioValue(input.dataset, holdings, cashEur, decisionDate);
      const dateScan = buildHistoricalFullScan({ dataset: input.dataset, catalog: input.catalog, date: decisionDate, minimumBars });
      const dateGate = PortfolioCandidateGate.apply(dateScan, cashBenchmarkAnnualPct, 12);
      const gateEntryByAsset = new Map(dateGate.entries.map(entry => [entry.assetId, entry]));
      const liveDecision = dateGate.scan.selected.length > 0
        ? InvestmentDecisionEngine.decide(dateGate.scan.dataset, { capitalEur: Math.max(1, current.equityEur), riskProfile: input.riskProfile, horizonYears: input.horizonYears }, new Date(`${decisionDate}T23:59:59Z`))
        : historicalCashOnlyDecision(dateScan, Math.max(1, current.equityEur), input.riskProfile, input.horizonYears);
      decisionStates.push(input.researchDirectSelector
        ? { date: decisionDate, regime: 'TIMESFM_DIRECT_SHADOW', method: input.researchDirectSelector.policy }
        : { date: decisionDate, regime: liveDecision.marketRegime, method: liveDecision.recommendedMethod });

      const simulated = buildSimulatedPortfolio({ holdings, cashEur, dataset: input.dataset, catalog: input.catalog, date: decisionDate });
      const healthMap = buildHistoricalHealthMap({ holdings, scan: dateGate.scan, dataset: input.dataset, catalog: input.catalog, date: decisionDate, cashBenchmarkAnnualPct, stateByAsset: positionHealthStateByAsset });
      const portfolioDecision = evaluate({
        portfolio: simulated.portfolio,
        scan: dateGate.scan,
        decision: liveDecision,
        fundMarketValues: simulated.fundMarketValues,
        positionHealth: healthMap,
        cashBenchmarkAnnualPct,
        researchReachTrace: input.researchDecisionReachTrace === true
      });

      const plannedByAsset = new Map<string, PlannedSignal>();
      const legacyRotationIncumbentByChallenger = new Map<string, string>();
      const rotationIncumbentsByChallenger = new Map<string, string[]>();
      for (const position of portfolioDecision.existingPositions) {
        if (position.assetId && position.rotationChallengerAssetId) legacyRotationIncumbentByChallenger.set(position.rotationChallengerAssetId, position.assetId);
        if (position.assetId && position.rotationChallengerAssetId && (position.action === 'REDUCE' || position.action === 'EXIT')) {
          const sources = rotationIncumbentsByChallenger.get(position.rotationChallengerAssetId) ?? [];
          if (!sources.includes(position.assetId)) sources.push(position.assetId);
          rotationIncumbentsByChallenger.set(position.rotationChallengerAssetId, sources);
        }
      }
      // A shared destination is one atomic group, not an arbitrary last source.
      const multiRotationGroups = new Map([...rotationIncumbentsByChallenger]
        .filter(([, sources]) => !input.researchDirectSelector && sources.length > 1)
        .map(([destination, sources]) => [destination, [...sources].sort()]));
      const multiDestinationBySource = new Map([...multiRotationGroups]
        .flatMap(([destination, sources]) => sources.map(source => [source, destination] as const)));
      for (const [destination, sources] of rotationIncumbentsByChallenger) {
        if (sources.some(source => multiDestinationBySource.has(source) && multiDestinationBySource.get(source) !== destination)) {
          throw new Error('REPLAY_MULTI_SOURCE_ROTATION_CONFLICTING_DESTINATIONS');
        }
      }
      const ensureAssessment = (assetId: string) => StrategyConsensusEngine.assess(dateGate.scan, assetId, cashBenchmarkAnnualPct);
      for (const contribution of portfolioDecision.contributions) {
        const item = catalogItem(input.catalog, contribution.assetId);
        if (!item) continue;
        const holding = holdings.get(contribution.assetId);
        const heldValue = holding ? holdingValue(input.dataset, holding, decisionDate) : 0;
        const currentWeight = current.equityEur > 0 ? heldValue / current.equityEur : 0;
        const targetValue = contribution.targetAssetValueEur ?? heldValue + contribution.amountEur;
        const assessment = ensureAssessment(contribution.assetId);
        const gateEntry = gateEntryByAsset.get(contribution.assetId);
        const health = holding ? healthMap[contribution.assetId] : undefined;
        plannedByAsset.set(contribution.assetId, {
          assessment,
          rotationPairAssetId: multiRotationGroups.has(contribution.assetId) ? null : legacyRotationIncumbentByChallenger.get(contribution.assetId) ?? null,
          signal: {
            id: `${decisionDate}_${contribution.assetId}_${holding ? 'ADD' : 'BUY'}`,
            signalDate: decisionDate,
            executionDate: null,
            assetId: contribution.assetId,
            ticker: contribution.ticker,
            action: holding ? 'ADD' : 'BUY',
            targetWeight: current.equityEur > 0 ? clamp(targetValue / current.equityEur, 0, 1) : 0,
            currentWeight,
            recommendedAmountEur: contribution.amountEur,
            consensusScore: assessment?.consensusScore ?? null,
            favorableVotes: assessment?.favorableVotes ?? null,
            unfavorableVotes: assessment?.unfavorableVotes ?? null,
            structuralDowntrend: assessment?.structuralDowntrend ?? false,
            buyTheDipCandidate: assessment?.buyTheDipCandidate ?? false,
            timingState: gateEntry?.timingState ?? contribution.timingState ?? null,
            timingSetup: gateEntry?.timingSetup ?? null,
            timingScore: gateEntry?.timingScore ?? null,
            suggestedInitialFraction: gateEntry?.suggestedInitialFraction ?? contribution.suggestedInitialFraction ?? null,
            ...healthAuditFields(health),
            ...trendAuditFields(assessment),
            executed: false, unitsDelta: 0, notionalEur: 0, feeEur: 0, realizedGainEur: 0, estimatedTaxEur: 0, taxDeferredTransferEur: 0, executionPriceEur: null,
            reason: contribution.reason
          }
        });
      }

      for (const position of portfolioDecision.existingPositions.filter(position => position.action === 'REDUCE' || position.action === 'EXIT')) {
        const holding = findHoldingForPosition(position, holdings, input.catalog);
        if (!holding) continue;
        const item = catalogItem(input.catalog, holding.assetId);
        if (!item) continue;
        const assessment = ensureAssessment(holding.assetId);
        const heldValue = holdingValue(input.dataset, holding, decisionDate);
        const currentWeight = current.equityEur > 0 ? heldValue / current.equityEur : 0;
        const reductionPct = position.action === 'EXIT' ? 100 : Math.max(0, Math.min(100, position.suggestedReductionPct ?? 50));
        const recommendedAmount = heldValue * reductionPct / 100;
        plannedByAsset.set(holding.assetId, {
          assessment,
          rotationPairAssetId: position.rotationChallengerAssetId ?? null,
          signal: {
            id: `${decisionDate}_${holding.assetId}_${position.action}`,
            signalDate: decisionDate, executionDate: null, assetId: holding.assetId, ticker: item.ticker,
            action: position.action as 'REDUCE' | 'EXIT', targetWeight: position.action === 'EXIT' ? 0 : currentWeight * (1 - reductionPct / 100), currentWeight,
            recommendedAmountEur: recommendedAmount,
            consensusScore: assessment?.consensusScore ?? null, favorableVotes: assessment?.favorableVotes ?? null, unfavorableVotes: assessment?.unfavorableVotes ?? null,
            structuralDowntrend: assessment?.structuralDowntrend ?? false, buyTheDipCandidate: assessment?.buyTheDipCandidate ?? false,
            timingState: null, timingSetup: null, timingScore: null, suggestedInitialFraction: null,
            ...healthAuditFields(healthMap[holding.assetId]),
            ...trendAuditFields(assessment),
            executed: false, unitsDelta: 0, notionalEur: 0, feeEur: 0, realizedGainEur: 0, estimatedTaxEur: 0, taxDeferredTransferEur: 0, executionPriceEur: null,
            reason: position.reason
          }
        });
      }

      if (input.researchDirectSelector) {
        const selectedAssetId = String(input.researchDirectSelector.selectionsByDate[decisionDate] ?? '').trim();
        if (!selectedAssetId) throw new Error(`REPLAY_DIRECT_SELECTOR_MISSING_SELECTION:${decisionDate}`);
        const selectedCandidate = dateScan.candidates.find(candidate => candidate.asset.assetId === selectedAssetId);
        if (!selectedCandidate || selectedCandidate.status !== 'ACCEPTED') {
          throw new Error(`REPLAY_DIRECT_SELECTOR_ASSET_NOT_ACCEPTED:${decisionDate}:${selectedAssetId}`);
        }
        const selectedItem = catalogItem(input.catalog, selectedAssetId);
        if (!selectedItem) throw new Error(`REPLAY_DIRECT_SELECTOR_ASSET_NOT_IN_CATALOG:${selectedAssetId}`);

        plannedByAsset.clear();
        multiRotationGroups.clear();
        multiDestinationBySource.clear();

        for (const holding of holdings.values()) {
          if (holding.assetId === selectedAssetId) continue;
          const item = catalogItem(input.catalog, holding.assetId);
          if (!item) continue;
          const heldValue = holdingValue(input.dataset, holding, decisionDate);
          const assessment = StrategyConsensusEngine.assess(dateScan, holding.assetId, cashBenchmarkAnnualPct);
          const currentWeight = current.equityEur > 0 ? heldValue / current.equityEur : 0;
          plannedByAsset.set(holding.assetId, {
            assessment,
            rotationPairAssetId: null,
            signal: {
              id: `${decisionDate}_${holding.assetId}_EXIT_TIMESFM_DIRECT`,
              signalDate: decisionDate,
              executionDate: null,
              assetId: holding.assetId,
              ticker: item.ticker,
              action: 'EXIT',
              targetWeight: 0,
              currentWeight,
              recommendedAmountEur: heldValue,
              consensusScore: assessment?.consensusScore ?? null,
              favorableVotes: assessment?.favorableVotes ?? null,
              unfavorableVotes: assessment?.unfavorableVotes ?? null,
              structuralDowntrend: assessment?.structuralDowntrend ?? false,
              buyTheDipCandidate: assessment?.buyTheDipCandidate ?? false,
              timingState: null,
              timingSetup: null,
              timingScore: null,
              suggestedInitialFraction: null,
              ...healthAuditFields(healthMap[holding.assetId]),
              ...trendAuditFields(assessment),
              executed: false,
              unitsDelta: 0,
              notionalEur: 0,
              feeEur: 0,
              realizedGainEur: 0,
              estimatedTaxEur: 0,
              taxDeferredTransferEur: 0,
              executionPriceEur: null,
              reason: `${input.researchDirectSelector.policy}: ${selectedItem.ticker} sustituye a ${item.ticker} como selección research directa.`
            }
          });
        }

        const selectedHolding = holdings.get(selectedAssetId);
        const selectedHeldValue = selectedHolding ? holdingValue(input.dataset, selectedHolding, decisionDate) : 0;
        const selectedCurrentWeight = current.equityEur > 0 ? selectedHeldValue / current.equityEur : 0;
        const desiredAdditionalEur = Math.max(0, current.equityEur - selectedHeldValue);
        if (desiredAdditionalEur > 0.005) {
          const assessment = StrategyConsensusEngine.assess(dateScan, selectedAssetId, cashBenchmarkAnnualPct);
          plannedByAsset.set(selectedAssetId, {
            assessment,
            rotationPairAssetId: null,
            signal: {
              id: `${decisionDate}_${selectedAssetId}_${selectedHolding ? 'ADD' : 'BUY'}_TIMESFM_DIRECT`,
              signalDate: decisionDate,
              executionDate: null,
              assetId: selectedAssetId,
              ticker: selectedItem.ticker,
              action: selectedHolding ? 'ADD' : 'BUY',
              targetWeight: 1,
              currentWeight: selectedCurrentWeight,
              recommendedAmountEur: desiredAdditionalEur,
              consensusScore: assessment?.consensusScore ?? null,
              favorableVotes: assessment?.favorableVotes ?? null,
              unfavorableVotes: assessment?.unfavorableVotes ?? null,
              structuralDowntrend: assessment?.structuralDowntrend ?? false,
              buyTheDipCandidate: assessment?.buyTheDipCandidate ?? false,
              timingState: null,
              timingSetup: null,
              timingScore: null,
              suggestedInitialFraction: null,
              ...healthAuditFields(selectedHolding ? healthMap[selectedAssetId] : undefined),
              ...trendAuditFields(assessment),
              executed: false,
              unitsDelta: 0,
              notionalEur: 0,
              feeEur: 0,
              realizedGainEur: 0,
              estimatedTaxEur: 0,
              taxDeferredTransferEur: 0,
              executionPriceEur: null,
              reason: `${input.researchDirectSelector.policy}: selección directa ${selectedItem.ticker}; objetivo shadow 100% del equity ejecutable.`
            }
          });
        }
      }

      const timingTraceIds = input.researchDirectSelector
        ? []
        : dateGate.entries.filter(entry => entry.timingState != null).map(entry => entry.assetId);
      const traceIds = new Set<string>([
        ...timingTraceIds,
        ...dateGate.scan.selected.slice(0, 5).map(candidate => candidate.asset.assetId),
        ...holdings.keys()
      ]);
      for (const assetId of traceIds) {
        if (plannedByAsset.has(assetId)) continue;
        const item = catalogItem(input.catalog, assetId);
        if (!item) continue;
        const assessment = ensureAssessment(assetId);
        const holding = holdings.get(assetId);
        const gateEntry = gateEntryByAsset.get(assetId);
        const health = holding ? healthMap[assetId] : undefined;
        const heldValue = holding ? holdingValue(input.dataset, holding, decisionDate) : 0;
        const currentWeight = current.equityEur > 0 ? heldValue / current.equityEur : 0;
        const traceAction: DynamicReplaySignalAction = holding ? (health?.action === 'WATCH' ? 'WATCH' : 'HOLD') : 'AVOID';
        const allocatorTrace = portfolioDecision.researchReachTrace;
        const gateStatus: NonNullable<DynamicReplaySignal['researchDecisionReach']>['gateStatus'] = gateEntry?.status ?? 'UNKNOWN';
        const researchDecisionReach = input.researchDecisionReachTrace && traceAction === 'AVOID' ? {
          gateStatus,
          gateReason: gateEntry?.reason ?? null,
          selectedInGateTopN: dateGate.scan.selected.some(row => row.asset.assetId === assetId),
          presentInOpportunityPool: allocatorTrace?.opportunityAssetIds.includes(assetId) ?? false,
          presentInAllocatorShortlist: allocatorTrace?.allocatorShortlistAssetIds.includes(assetId) ?? false,
          allocatorNonFundingReason: allocatorTrace?.nonFundingReasonByAssetId[assetId]
            ?? (gateEntry?.status !== 'ELIGIBLE' ? 'GATE_REJECTED'
              : !(allocatorTrace?.opportunityAssetIds.includes(assetId)) ? 'NOT_IN_OPPORTUNITY_POOL'
                : 'NON_FUNDED_REASON_UNAVAILABLE'),
          baseDeployableToAssetsEur: allocatorTrace?.baseDeployableToAssetsEur ?? null,
          ...(allocatorTrace?.capitalMobilityShadow ? {
            capitalMobilityComparison: {
              candidatePoolCount: allocatorTrace.capitalMobilityShadow.comparedOpportunityCount,
              displayedCandidateCount: allocatorTrace.capitalMobilityShadow.displayedOpportunityCount,
              comparedPairs: allocatorTrace.capitalMobilityShadow.potentialPairs.filter(
                pair => pair.challengerAssetId === assetId
              )
            }
          } : {})
        } : undefined;
        const traceReason = holding
          ? health?.reason ?? 'La cadena operativa actual no exige mover esta posición en esta fecha.'
          : gateEntry?.timingState === 'WAIT'
            ? `Entrada no financiada: Entry Timing = WAIT (${gateEntry.timingSetup ?? 'NONE'}, score ${gateEntry.timingScore ?? 'N/D'}).`
            : 'Candidato sin una compra financiada por la cadena operativa actual en esta fecha.';
        plannedByAsset.set(assetId, {
          assessment,
          rotationPairAssetId: null,
          signal: {
            id: `${decisionDate}_${assetId}_${traceAction}`,
            signalDate: decisionDate, executionDate: null, assetId, ticker: item.ticker,
            action: traceAction, targetWeight: currentWeight, currentWeight, recommendedAmountEur: 0,
            consensusScore: assessment?.consensusScore ?? gateEntry?.consensusScore ?? null,
            favorableVotes: assessment?.favorableVotes ?? gateEntry?.favorableVotes ?? null,
            unfavorableVotes: assessment?.unfavorableVotes ?? gateEntry?.unfavorableVotes ?? null,
            structuralDowntrend: assessment?.structuralDowntrend ?? false,
            buyTheDipCandidate: assessment?.buyTheDipCandidate ?? false,
            timingState: gateEntry?.timingState ?? null,
            timingSetup: gateEntry?.timingSetup ?? null,
            timingScore: gateEntry?.timingScore ?? null,
            suggestedInitialFraction: gateEntry?.suggestedInitialFraction ?? null,
            ...healthAuditFields(health),
            ...trendAuditFields(assessment),
            ...(researchDecisionReach ? { researchDecisionReach } : {}),
            executed: false, unitsDelta: 0, notionalEur: 0, feeEur: 0, realizedGainEur: 0, estimatedTaxEur: 0, taxDeferredTransferEur: 0, executionPriceEur: null,
            reason: traceReason
          }
        });
      }

      const planned = [...plannedByAsset.values()];
      const tradePlans = planned.filter(plan => ['BUY', 'ADD', 'REDUCE', 'EXIT'].includes(plan.signal.action));
      const nextDates = tradePlans.map(plan => nextBarAfter(input.dataset, plan.signal.assetId, decisionDate)).filter(Boolean).map(bar => isoDate(bar!.timestamp));
      const commonExecutionDate = nextDates.length === tradePlans.length && nextDates.length ? [...nextDates].sort().at(-1)! : null;
      const observedRotations = rotationExecutionAudit?.plan(decisionDate, liveDecision.asOfDate, commonExecutionDate,
        rotationIncumbentsByChallenger, tradePlans);

      if (commonExecutionDate) {
        // A missing quote is handled by the existing non-executable-plan logic.
        // A *later* quote cannot fund or price a trade in an earlier batch.
        const laterExecutionBar = tradePlans.map(plan =>
          executionBarOnOrAfter(input.dataset, plan.signal.assetId, commonExecutionDate)
        ).find(bar => bar != null && isoDate(bar.timestamp) !== commonExecutionDate);
        if (laterExecutionBar) throw replayChronologyError('REPLAY_EXECUTION_BATCH_DATE_MISMATCH', decisionDate, commonExecutionDate, isoDate(laterExecutionBar.timestamp));
      }
      if (commonExecutionDate) synchronizedBatches.stage({ decisionDate, executionDate: commonExecutionDate, execute: () => {
        if (commonExecutionDate) advanceCashTo(commonExecutionDate);
        const blockedRotationSellIds = new Set<string>();
        const blockedRotationBuyIds = new Set<string>();
        const rotationSales = tradePlans.filter(plan => (plan.signal.action === 'REDUCE' || plan.signal.action === 'EXIT') && plan.rotationPairAssetId);
        const destinationBuy = (destination: string) => tradePlans.find(plan =>
          (plan.signal.action === 'BUY' || plan.signal.action === 'ADD') && plan.signal.assetId === destination
        );
        // Preview the entire group before any holdings or cash are mutated.
        // Match the exact sale and execution rules used by the existing 1:1 path.
        for (const [destination, sources] of multiRotationGroups) {
          const buy = destinationBuy(destination);
          let executable = Boolean(buy);
          let availableAfterSales = cashEur;
          for (const source of sources) {
            const sale = rotationSales.find(plan => plan.signal.assetId === source && plan.rotationPairAssetId === destination);
            const holding = holdings.get(source);
            const bar = executionBarOnOrAfter(input.dataset, source, commonExecutionDate);
            if (!sale || !holding || !bar || !(bar.open > 0)) { executable = false; continue; }
            let units = sale.signal.action === 'EXIT'
              ? holding.units : Math.min(holding.units, sale.signal.recommendedAmountEur / bar.open);
            if (holding.instrumentType === 'ETF_ETC' && !holding.initialStateFractional) units = Math.floor(units + 1e-9);
            if (!(units > 1e-12)) { executable = false; continue; }
            const gross = units * bar.open;
            const fee = holding.instrumentType === 'ETF_ETC' ? brokerCommission(gross) : 0;
            if (holding.instrumentType === 'ETF_ETC' && !orderEconomicallyExecutable(gross, current.equityEur)) { executable = false; continue; }
            const basisPreview = holding.units > 0 ? fiscalBasis(holding.fiscalLots) * (units / holding.units) : 0;
            const conservativeTaxReserve = Math.max(0, gross - fee - basisPreview) * 0.30;
            availableAfterSales += Math.max(0, gross - fee - conservativeTaxReserve);
          }
          if (executable && buy) {
            const bar = executionBarOnOrAfter(input.dataset, destination, commonExecutionDate);
            if (!bar || !(bar.open > 0)) executable = false;
            else if (instrumentType(input.catalog, destination) === 'MUTUAL_FUND') {
              executable = Math.min(buy.signal.recommendedAmountEur, availableAfterSales) / bar.open > 1e-12;
            } else {
              let units = Math.floor(Math.min(buy.signal.recommendedAmountEur, availableAfterSales) / bar.open + 1e-9);
              let fee = units > 0 ? brokerCommission(units * bar.open) : 0;
              while (units > 0 && units * bar.open + fee > availableAfterSales + 1e-9) {
                units--; fee = units > 0 ? brokerCommission(units * bar.open) : 0;
              }
              executable = units > 0 && orderEconomicallyExecutable(units * bar.open, current.equityEur);
            }
          }
          observedRotations?.preflight(destination, executable);
          if (!executable) {
            blockedRotationBuyIds.add(destination);
            for (const source of sources) blockedRotationSellIds.add(source);
            const reason = ' [REPLAY_MULTI_SOURCE_ROTATION_BLOCKED] Rotación agrupada bloqueada: uno o más orígenes o el destino no son ejecutables en la misma sesión; se conservan todos los orígenes.';
            for (const sale of rotationSales.filter(plan => plan.rotationPairAssetId === destination)) sale.signal.reason += reason;
            if (buy) buy.signal.reason += reason;
          }
        }
        // Keep the existing singleton path, including cost and timing semantics.
        for (const salePlan of rotationSales) {
          if (multiRotationGroups.has(salePlan.rotationPairAssetId!)) continue;
          const challengerAssetId = salePlan.rotationPairAssetId!;
          const challengerPlan = tradePlans.find(plan =>
            (plan.signal.action === 'BUY' || plan.signal.action === 'ADD')
            && plan.signal.assetId === challengerAssetId
            && plan.rotationPairAssetId === salePlan.signal.assetId
          );
          let executablePair = Boolean(challengerPlan);
          const saleHolding = holdings.get(salePlan.signal.assetId);
          const saleBar = executionBarOnOrAfter(input.dataset, salePlan.signal.assetId, commonExecutionDate);
          if (!saleHolding || !saleBar || !(saleBar.open > 0)) executablePair = false;

          let availableAfterSale = cashEur;
          if (executablePair && saleHolding && saleBar) {
            let unitsToSell = salePlan.signal.action === 'EXIT'
              ? saleHolding.units
              : Math.min(saleHolding.units, salePlan.signal.recommendedAmountEur / saleBar.open);
            if (saleHolding.instrumentType === 'ETF_ETC' && !saleHolding.initialStateFractional) unitsToSell = Math.floor(unitsToSell + 1e-9);
            if (!(unitsToSell > 1e-12)) executablePair = false;
            else {
              const gross = unitsToSell * saleBar.open;
              const fee = saleHolding.instrumentType === 'ETF_ETC' ? brokerCommission(gross) : 0;
              if (saleHolding.instrumentType === 'ETF_ETC' && !orderEconomicallyExecutable(gross, current.equityEur)) executablePair = false;
              const basisPreview = saleHolding.units > 0 ? fiscalBasis(saleHolding.fiscalLots) * (unitsToSell / saleHolding.units) : 0;
              const conservativeTaxReserve = Math.max(0, gross - fee - basisPreview) * 0.30;
              availableAfterSale += Math.max(0, gross - fee - conservativeTaxReserve);
            }
          }

          if (executablePair && challengerPlan) {
            const buyBar = executionBarOnOrAfter(input.dataset, challengerPlan.signal.assetId, commonExecutionDate);
            const type = instrumentType(input.catalog, challengerPlan.signal.assetId);
            if (!buyBar || !(buyBar.open > 0)) executablePair = false;
            else if (type === 'MUTUAL_FUND') {
              const desiredSpend = Math.min(challengerPlan.signal.recommendedAmountEur, availableAfterSale);
              executablePair = desiredSpend > 1e-9;
            } else {
              const desiredSpend = Math.min(challengerPlan.signal.recommendedAmountEur, availableAfterSale);
              let unitsToBuy = Math.floor(desiredSpend / buyBar.open + 1e-9);
              let fee = unitsToBuy > 0 ? brokerCommission(unitsToBuy * buyBar.open) : 0;
              while (unitsToBuy > 0 && unitsToBuy * buyBar.open + fee > availableAfterSale + 1e-9) {
                unitsToBuy--;
                fee = unitsToBuy > 0 ? brokerCommission(unitsToBuy * buyBar.open) : 0;
              }
              executablePair = unitsToBuy > 0 && orderEconomicallyExecutable(unitsToBuy * buyBar.open, current.equityEur);
            }
          }

          observedRotations?.preflight(challengerAssetId, executablePair);
          if (!executablePair) {
            blockedRotationSellIds.add(salePlan.signal.assetId);
            blockedRotationBuyIds.add(challengerAssetId);
            const auditSuffix = ' Ejecución bloqueada: la rotación 1:1 es atómica y el challenger no era realmente ejecutable en la misma fecha; se conserva el incumbent y no se abre una plaza ficticia.';
            salePlan.signal.reason += auditSuffix;
            if (challengerPlan) challengerPlan.signal.reason += auditSuffix;
          }
        }

        const executedSales: ExecutedSale[] = [];
        const salePlans = tradePlans.filter(plan => plan.signal.action === 'REDUCE' || plan.signal.action === 'EXIT');
        // Keep unrelated sales in the existing order. Stabilize only source order
        // inside each shared destination so input row order cannot alter its lots.
        const orderedSales: PlannedSignal[] = [];
        const emittedDestinations = new Set<string>();
        for (const sale of salePlans) {
          const destination = multiDestinationBySource.get(sale.signal.assetId);
          if (!destination) orderedSales.push(sale);
          else if (!emittedDestinations.has(destination)) {
            emittedDestinations.add(destination);
            for (const source of multiRotationGroups.get(destination)!) {
              const member = salePlans.find(plan => plan.signal.assetId === source);
              if (member) orderedSales.push(member);
            }
          }
        }
        for (const plan of orderedSales) {
          if (blockedRotationSellIds.has(plan.signal.assetId)) continue;
          const holding = holdings.get(plan.signal.assetId);
          const bar = executionBarOnOrAfter(input.dataset, plan.signal.assetId, commonExecutionDate);
          if (!holding || !bar || !(bar.open > 0)) continue;
          const price = bar.open;
          let unitsToSell = plan.signal.action === 'EXIT' ? holding.units : Math.min(holding.units, plan.signal.recommendedAmountEur / price);
          if (holding.instrumentType === 'ETF_ETC' && !holding.initialStateFractional) unitsToSell = Math.floor(unitsToSell + 1e-9);
          if (!(unitsToSell > 1e-12)) continue;
          const gross = unitsToSell * price;
          const fee = holding.instrumentType === 'ETF_ETC' ? brokerCommission(gross) : 0;
          if (holding.instrumentType === 'ETF_ETC' && !orderEconomicallyExecutable(gross, current.equityEur)) continue;
          const { costEur: basis, fiscalConsumed } = consumeLots(holding, unitsToSell);
          const realizedGain = gross - fee - basis;
          cashEur += Math.max(0, gross - fee);
          holding.units = Math.max(0, holding.units - unitsToSell);
          if (holding.units <= 1e-12) {
            holdings.delete(holding.assetId);
            positionHealthStateByAsset.delete(holding.assetId);
          } else if (plan.signal.action === 'REDUCE') {
            positionHealthStateByAsset.delete(holding.assetId);
          }
          totalFeesEur += fee;
          Object.assign(plan.signal, { executed: true, executionDate: isoDate(bar.timestamp), unitsDelta: -unitsToSell, notionalEur: gross, feeEur: fee, realizedGainEur: realizedGain, executionPriceEur: price });
          executedSales.push({ plan, holdingType: holding.instrumentType, grossEur: gross, feeEur: fee, costBasisEur: basis, fiscalConsumed, realizedGainEur: realizedGain, transferPlannedEur: 0, transferRemainingEur: 0 });
        }

        for (const [destination, sources] of multiRotationGroups) {
          const sold = sources.filter(source => executedSales.some(sale => sale.plan.signal.assetId === source)).length;
          if (blockedRotationBuyIds.has(destination) ? sold !== 0 : sold !== sources.length) {
            throw new Error('REPLAY_MULTI_SOURCE_ROTATION_INCOMPLETE_SALES');
          }
        }
        const buyPlans = tradePlans.filter(plan => plan.signal.action === 'BUY' || plan.signal.action === 'ADD').sort((a, b) => {
          const rotationRank = Number(Boolean(b.rotationPairAssetId || multiRotationGroups.has(b.signal.assetId))) - Number(Boolean(a.rotationPairAssetId || multiRotationGroups.has(a.signal.assetId)));
          if (rotationRank) return rotationRank;
          const typeA = instrumentType(input.catalog, a.signal.assetId), typeB = instrumentType(input.catalog, b.signal.assetId);
          if (typeA !== typeB) return typeA === 'MUTUAL_FUND' ? -1 : 1;
          const amountRank = b.signal.recommendedAmountEur - a.signal.recommendedAmountEur;
          if (amountRank) return amountRank;
          const groupedA = multiRotationGroups.has(a.signal.assetId), groupedB = multiRotationGroups.has(b.signal.assetId);
          // Stable total tie-break among grouped destinations; preserve legacy
          // relative ordering among all ungrouped destinations.
          return Number(groupedB) - Number(groupedA) || (groupedA && groupedB ? a.signal.assetId.localeCompare(b.signal.assetId) : 0);
        });
        const fundSales = executedSales.filter(sale => sale.holdingType === 'MUTUAL_FUND');
        const legacyFundSales = fundSales.filter(sale => !multiDestinationBySource.has(sale.plan.signal.assetId));
        // A grouped fund sale can defer tax only into its own fund destination.
        // The preexisting legacy pool is unchanged for decisions without groups.
        for (const [destination, sources] of multiRotationGroups) {
          const buy = destinationBuy(destination);
          if (!buy || blockedRotationBuyIds.has(destination) || instrumentType(input.catalog, destination) !== 'MUTUAL_FUND') continue;
          let remaining = buy.signal.recommendedAmountEur;
          for (const sale of fundSales.filter(sale => sources.includes(sale.plan.signal.assetId))) {
            const paired = Math.min(sale.grossEur, Math.max(0, remaining));
            sale.transferPlannedEur = paired; sale.transferRemainingEur = paired; sale.plan.signal.taxDeferredTransferEur = paired; remaining -= paired;
          }
        }
        const desiredFundBuyEur = buyPlans.filter(plan => {
          if (multiRotationGroups.has(plan.signal.assetId) || blockedRotationBuyIds.has(plan.signal.assetId) || instrumentType(input.catalog, plan.signal.assetId) !== 'MUTUAL_FUND') return false;
          const bar = executionBarOnOrAfter(input.dataset, plan.signal.assetId, commonExecutionDate);
          return Boolean(bar && bar.open > 0 && plan.signal.recommendedAmountEur / bar.open > 1e-12);
        }).reduce((sum, plan) => sum + plan.signal.recommendedAmountEur, 0);
        let remainingTransferPotential = Math.min(legacyFundSales.reduce((sum, sale) => sum + sale.grossEur, 0), desiredFundBuyEur);
        for (const sale of legacyFundSales) {
          const paired = Math.min(sale.grossEur, remainingTransferPotential);
          sale.transferPlannedEur = paired; sale.transferRemainingEur = paired; sale.plan.signal.taxDeferredTransferEur = paired; remainingTransferPotential -= paired;
        }

        for (const sale of executedSales) {
          const taxableGain = replayTaxablePositiveGain(sale.realizedGainEur, sale.grossEur, sale.holdingType === 'MUTUAL_FUND' ? sale.transferPlannedEur : 0);
          const tax = taxForPositiveGain(taxableGain, commonExecutionDate, taxSettings, positiveGainByYear);
          sale.plan.signal.estimatedTaxEur = tax;
          cashEur = Math.max(0, cashEur - tax); totalEstimatedTaxEur += tax;
          const signal = sale.plan.signal;
          events.push({ id: `event_${signal.id}`, date: commonExecutionDate, type: signal.action as 'REDUCE' | 'EXIT', ticker: signal.ticker, amountEur: sale.grossEur, feeEur: sale.feeEur, taxEur: tax, realizedGainEur: sale.realizedGainEur, label: `${signal.action === 'EXIT' ? 'SALIR' : 'REDUCIR'} ${signal.ticker}`, detail: `${sale.grossEur.toFixed(2)} € vendidos · comisión ${sale.feeEur.toFixed(2)} € · ${sale.transferPlannedEur > 0 ? 'diferencia fiscal antes del diferimiento' : 'plusvalía realizada'} ${sale.realizedGainEur.toFixed(2)} € · reserva fiscal ${tax.toFixed(2)} €${sale.transferPlannedEur > 0 ? ` · ${sale.transferPlannedEur.toFixed(2)} € preparados para traspaso` : ''}.` });
        }

        // Earmark actual group net proceeds, capped at its canonical target.
        // This is a replay ledger partition, not a new order or real settlement.
        const groupCashReserve = new Map<string, number>();
        for (const [destination, sources] of multiRotationGroups) {
          if (blockedRotationBuyIds.has(destination)) continue;
          const buy = destinationBuy(destination)!;
          const net = executedSales.filter(sale => sources.includes(sale.plan.signal.assetId))
            .reduce((sum, sale) => sum + Math.max(0, sale.grossEur - sale.feeEur - sale.plan.signal.estimatedTaxEur), 0);
          groupCashReserve.set(destination, Math.min(net, buy.signal.recommendedAmountEur));
        }
        for (const plan of buyPlans) {
          if (blockedRotationBuyIds.has(plan.signal.assetId)) continue;
          const bar = executionBarOnOrAfter(input.dataset, plan.signal.assetId, commonExecutionDate);
          if (!bar || !(bar.open > 0) || cashEur <= 0) continue;
          const type = instrumentType(input.catalog, plan.signal.assetId);
          const existing = holdings.get(plan.signal.assetId);
          const price = bar.open;
          // The deferred portion has already been excluded from the immediate tax reserve.
          // It is earmarked for the paired fund subscriptions, not unrelated ETF buys.
          const transferReserved = fundSales.reduce((sum, sale) => sum + sale.transferRemainingEur, 0);
          const grouped = multiRotationGroups.has(plan.signal.assetId);
          const otherGroupCash = [...groupCashReserve].filter(([destination]) => destination !== plan.signal.assetId).reduce((sum, [, amount]) => sum + amount, 0);
          const legacyTransferReserved = legacyFundSales.reduce((sum, sale) => sum + sale.transferRemainingEur, 0);
          // Own group's fiscal reserves are part of its net receipts and must
          // not be subtracted twice. Other buyers cannot consume either reserve.
          const spendableCash = Math.max(0, cashEur - otherGroupCash
            - (grouped || type !== 'MUTUAL_FUND' ? legacyTransferReserved : 0));
          const desiredSpend = Math.min(plan.signal.recommendedAmountEur, spendableCash);
          let unitsToBuy = 0, fee = 0, spend = 0;
          if (type === 'MUTUAL_FUND') {
            spend = desiredSpend; unitsToBuy = spend / price;
          } else {
            unitsToBuy = Math.floor(desiredSpend / price + 1e-9);
            fee = unitsToBuy > 0 ? brokerCommission(unitsToBuy * price) : 0;
            while (unitsToBuy > 0 && unitsToBuy * price + fee > spendableCash + 1e-9) { unitsToBuy--; fee = unitsToBuy > 0 ? brokerCommission(unitsToBuy * price) : 0; }
            spend = unitsToBuy * price + fee;
            if (unitsToBuy > 0 && !orderEconomicallyExecutable(unitsToBuy * price, current.equityEur)) { unitsToBuy = 0; spend = 0; fee = 0; }
          }
          if (!(unitsToBuy > 1e-12) || spend > spendableCash + 1e-9) {
            // Do not return a one-sided 1:1 rotation when earmarked fund cash
            // creates a conflict after an incumbent sale was already simulated.
            if (transferReserved > 1e-9 && plan.rotationPairAssetId &&
                executedSales.some(sale => sale.plan.signal.assetId === plan.rotationPairAssetId)) {
              throw new Error('REPLAY_FISCAL_TRANSFER_ROTATION_CASH_CONFLICT');
            }
            continue;
          }
          cashEur = Math.max(0, cashEur - spend);
          groupCashReserve.delete(plan.signal.assetId);
          const nextHolding: Holding = existing ?? { assetId: plan.signal.assetId, ticker: plan.signal.ticker, instrumentType: type, units: 0, lots: [], fiscalLots: [] };
          const destinationFiscalLots: ReplayFiscalLot[] = [];
          if (plan.signal.action === 'ADD') positionHealthStateByAsset.delete(plan.signal.assetId);
          totalFeesEur += fee;
          Object.assign(plan.signal, { executed: true, executionDate: isoDate(bar.timestamp), unitsDelta: unitsToBuy, notionalEur: unitsToBuy * price, feeEur: fee, executionPriceEur: price });

          if (type === 'MUTUAL_FUND') {
            let transferNeed = plan.signal.notionalEur;
            const eligibleFundSales = grouped
              ? fundSales.filter(sale => multiDestinationBySource.get(sale.plan.signal.assetId) === plan.signal.assetId)
              : legacyFundSales;
            for (const sale of eligibleFundSales) {
              if (transferNeed <= 1e-9) break;
              const amount = Math.min(transferNeed, sale.transferRemainingEur);
              if (amount <= 1e-9) continue;
              sale.transferRemainingEur -= amount; transferNeed -= amount; plan.signal.taxDeferredTransferEur += amount; totalTransferredEur += amount;
              destinationFiscalLots.push(...deferredReplayFiscalLots(sale.fiscalConsumed, sale.grossEur, amount, price));
              events.push({ id: `transfer_${sale.plan.signal.id}_${plan.signal.id}_${events.length}`, date: commonExecutionDate, type: 'TRANSFER', sourceTicker: sale.plan.signal.ticker, targetTicker: plan.signal.ticker, amountEur: amount, feeEur: 0, taxEur: 0, realizedGainEur: 0, label: `TRASPASO ${sale.plan.signal.ticker} → ${plan.signal.ticker}`, detail: `${amount.toFixed(2)} € tratados como traspaso fondo→fondo fiscalmente diferido; impuesto inmediato estimado 0 € para esa parte, conservando el coste y fecha fiscales simulados del origen.` });
            }
          }
          // The destination entry remains a market purchase in holdings. Its fiscal
          // lots consist of the transferred basis plus new-money basis, if any.
          if (plan.signal.taxDeferredTransferEur > 0) {
            const freshCashEur = Math.max(0, spend - plan.signal.taxDeferredTransferEur);
            if (freshCashEur > 0) destinationFiscalLots.push({ units: freshCashEur / price, costEur: freshCashEur, acquisitionDate: commonExecutionDate });
          }
          nextHolding.units += unitsToBuy;
          addLot(nextHolding, unitsToBuy, spend, commonExecutionDate, destinationFiscalLots.length ? destinationFiscalLots : undefined);
          holdings.set(nextHolding.assetId, nextHolding);
          events.push({ id: `event_${plan.signal.id}`, date: commonExecutionDate, type: plan.signal.action as 'BUY' | 'ADD', ticker: plan.signal.ticker, amountEur: plan.signal.notionalEur, feeEur: fee, taxEur: 0, realizedGainEur: 0, label: `${plan.signal.action === 'BUY' ? 'COMPRAR' : 'AÑADIR'} ${plan.signal.ticker}`, detail: `${plan.signal.notionalEur.toFixed(2)} € invertidos · comisión ${fee.toFixed(2)} €${plan.signal.taxDeferredTransferEur > 0 ? ` · ${plan.signal.taxDeferredTransferEur.toFixed(2)} € procedentes de traspaso fiscalmente diferido` : ''}.` });
        }
        for (const [destination, sources] of multiRotationGroups) {
          const sold = sources.filter(source => executedSales.some(sale => sale.plan.signal.assetId === source)).length;
          const bought = destinationBuy(destination)?.signal.executed === true;
          if (blockedRotationBuyIds.has(destination) ? sold !== 0 || bought : sold !== sources.length || !bought) {
            // Never return a report with a one-sided grouped rotation, including
            // a late conflict between the reserves and available whole units.
            throw new Error('REPLAY_MULTI_SOURCE_ROTATION_INCOMPLETE_GROUP');
          }
        }
        if (fundSales.some(sale => sale.transferRemainingEur > 1e-7)) {
          // A report must not credit tax deferral to a transfer that never completed.
          throw new Error('REPLAY_FISCAL_TRANSFER_UNCONSUMED_RESERVE');
        }
        cashBook?.record(commonExecutionDate, 'BATCH', cashEur);
      }});

      signals.push(...planned.map(plan => plan.signal));
      lastDecisionDate = decisionDate;
      decisions++;
    }

    if (!firstDecisionDate) throw new Error('No hay una fecha con suficiente historia causal para iniciar el replay dinámico.');
    synchronizedBatches.flushThrough(endDate);
    advanceCashTo(endDate);
    const resultStartDate = input.initialPortfolio || earlyExternalCashFlowAccounting ? input.startDate : firstDecisionDate;
    cashBook?.record(endDate, 'FINAL', cashEur);
    const finalPortfolio = portfolioValue(input.dataset, holdings, cashEur, endDate);
    const finalValueEur = finalPortfolio.equityEur;
    const performance = cashFlowAdjustedPerformance({ finalValueEur, initialCapitalEur: input.initialCapitalEur, appliedFlows: appliedExternalCashFlows });
    const totalReturnPct = normalizedExternalCashFlows.length ? performance.returnPct : (finalValueEur / input.initialCapitalEur - 1) * 100;
    const allCash = normalizedExternalCashFlows.length
      ? allCashBenchmarkWithAppliedFlows({ initialCapitalEur: input.initialCapitalEur, annualPct: cashBenchmarkAnnualPct, startDate: resultStartDate, endDate, appliedFlows: appliedExternalCashFlows })
      : allCashBenchmark(input.initialCapitalEur, cashBenchmarkAnnualPct, resultStartDate, endDate);

    let staticFinal: number | null = null;
    let staticReturn: number | null = null;
    if (input.initialPortfolio) {
      // Passive comparison has its own original holdings and initial cash.
      // Daily chart observations must not book interest/tax reinvestments;
      // its only cash anchors are actual external flows, like HOLD_ONLY.
      // Re-seed because the engine has already mutated its holdings and lots.
      const passive = seedInitialPortfolio({ dataset: input.dataset, catalog: input.catalog, startDate: input.startDate, initialCapitalEur: input.initialCapitalEur, initialPortfolio: input.initialPortfolio });
      const passiveCash = projectIndependentReplayCashBenchmark({
        initialCapitalEur: passive.cashEur, annualPct: cashBenchmarkAnnualPct,
        startDate: input.startDate, appliedFlows: appliedExternalCashFlows, dates: [endDate]
      }).get(endDate)!;
      staticFinal = portfolioValue(input.dataset, passive.holdings, passiveCash, endDate).equityEur;
      staticReturn = normalizedExternalCashFlows.length
        ? cashFlowAdjustedPerformance({ finalValueEur: staticFinal, initialCapitalEur: input.initialCapitalEur, appliedFlows: appliedExternalCashFlows }).returnPct
        : (staticFinal / input.initialCapitalEur - 1) * 100;
    } else if (!normalizedExternalCashFlows.length) {
      const staticResult = HistoricalDecisionReplayEngine.run({ dataset: input.dataset, catalog: input.catalog, requestedDates: [input.startDate], initialCapitalEur: input.initialCapitalEur, riskProfile: input.riskProfile, horizonYears: input.horizonYears, cashBenchmarkAnnualPct, minimumBars }).cases[0] ?? null;
      staticFinal = staticResult?.finalValueEur ?? null;
      staticReturn = staticResult?.totalReturnPct ?? null;
    }

    const material = signals.filter(signal => !signal.isInitialAllocation && ['BUY', 'ADD', 'REDUCE', 'EXIT'].includes(signal.action));
    const equityPath = buildDailyEquityPath({ dataset: input.dataset, signals, initialCapitalEur: input.initialCapitalEur, cashBenchmarkAnnualPct, startDate: resultStartDate, endDate, decisionStates, appliedExternalCashFlows, preserveEarlyFlowDates: earlyExternalCashFlowAccounting, markPreDecisionAccounting: seededDelayedCashAccounting });
    const timingStateCounts = timingCounts(signals);
    const trendProtectionV1Counts = trendProtectionCounts(signals);
    const deploymentHorizons = buildDeploymentHorizons({ path: equityPath, signals, initialCapitalEur: input.initialCapitalEur });

    cashBook?.complete();
    return {
      requestedStartDate: input.startDate, startDate: resultStartDate, endDate, frequency, initialCapitalEur: input.initialCapitalEur,
      ...(earlyExternalCashFlowAccounting || seededDelayedCashAccounting ? { firstCausalDecisionDate: firstDecisionDate } : {}),
      simulationMode, initialPortfolioSource,
      externalCashFlowMode: normalizedExternalCashFlows.length ? 'EXPLICIT' : 'NONE',
      appliedExternalCashFlows,
      totalExternalContributionsEur: performance.summary.contributionsEur,
      totalExternalWithdrawalsEur: performance.summary.withdrawalsEur,
      netExternalCashFlowEur: performance.summary.netExternalCashFlowEur,
      cashFlowAdjustedProfitEur: performance.profitEur,
      cashFlowAdjustedReturnPct: performance.returnPct,
      finalValueEur, totalReturnPct, staticBuyHoldFinalEur: staticFinal, staticBuyHoldReturnPct: staticReturn,
      allCashFinalEur: allCash.finalEur, allCashReturnPct: allCash.returnPct,
      excessFinalEurVsStatic: staticFinal == null ? null : finalValueEur - staticFinal,
      excessReturnVsStaticPctPoints: staticReturn == null ? null : totalReturnPct - staticReturn,
      excessFinalEurVsCash: finalValueEur - allCash.finalEur, excessReturnVsCashPctPoints: totalReturnPct - allCash.returnPct,
      decisionPathMaxDrawdownPct: pathMaxDrawdown(equityPath), decisions, materialSignals: material.length,
      executedBuys: signals.filter(signal => !signal.isInitialAllocation && signal.action === 'BUY' && signal.executed).length,
      executedAdds: signals.filter(signal => !signal.isInitialAllocation && signal.action === 'ADD' && signal.executed).length,
      executedReductions: signals.filter(signal => !signal.isInitialAllocation && signal.action === 'REDUCE' && signal.executed).length,
      executedExits: signals.filter(signal => !signal.isInitialAllocation && signal.action === 'EXIT' && signal.executed).length,
      timingStateCounts, trendProtectionV1Counts, deploymentHorizons,
      totalFeesEur, totalEstimatedTaxEur, totalTransferredEur, cashInterestEur,
      taxMethod: taxSettings.contextConfirmed ? 'CONFIGURED_PROGRESSIVE' : 'CONSERVATIVE_MAX_RATE',
      operationalParity: 'CURRENT_IN_UNIVERSE_CHAIN',
      ...(rotationExecutionAudit ? {rotationExecutionAudit: rotationExecutionAudit.finish()} : {}),
      signals, events: events.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)), equityPath,
      notes: [
        input.initialPortfolio
          ? `El replay parte de una cartera inicial ${initialPortfolioSource}: ${input.initialPortfolio.allocations.length} posiciones y ${input.initialPortfolio.cashEur.toFixed(2)} € de cash; esa asignación es estado inicial y no una decisión del motor.`
          : 'El replay parte de cero, exactamente como el comportamiento histórico anterior a esta ampliación.',
        normalizedExternalCashFlows.length
          ? `Flujos externos EXPLÍCITOS: ${performance.summary.contributionsEur.toFixed(2)} € de aportaciones y ${performance.summary.withdrawalsEur.toFixed(2)} € de retiradas. Se aplican causalmente antes de la siguiente decisión/ejecución que pueda observarlos. MONTHLY sigue siendo sólo frecuencia de decisión.`
          : 'No hay flujos externos: MONTHLY/DAILY/WEEKLY/QUARTERLY sólo controlan la frecuencia de decisión y nunca crean aportaciones implícitas.',
        ...(earlyExternalCashFlowAccounting ? [`Contabilidad desde ${input.startDate}: hubo flujos explícitos anteriores a la primera decisión causal (${firstDecisionDate}). Se mantienen sus fechas y remuneración; no hay órdenes anteriores a esa decisión.`] : []),
        ...(seededDelayedCashAccounting && !earlyExternalCashFlowAccounting ? [`La cartera inicial ya existe el ${input.startDate}: el efectivo se remunera desde esa fecha. Primera decisión causal ${firstDecisionDate}; no hay órdenes del motor anteriores a esa revisión.`] : []),
        normalizedExternalCashFlows.length
          ? `Rentabilidad ajustada por flujos: beneficio ${performance.profitEur.toFixed(2)} € y retorno simple ${performance.returnPct.toFixed(2)}% sobre capital bruto aportado; las aportaciones no cuentan como rendimiento.`
          : 'Sin flujos externos, totalReturnPct conserva exactamente la semántica histórica previa.',
        normalizedExternalCashFlows.length && !input.initialPortfolio
          ? 'Con flujos externos y replay desde cero, el benchmark estático one-shot se deja N/D: no se inventa cómo habría invertido aportaciones futuras un benchmark que no soporta flujos.'
          : 'El benchmark estático conserva su semántica anterior cuando es comparable.',
        'Cada fecha reconstruye la misma cadena operativa in-universe que usa la pantalla actual: universo REAL → cash+consenso → PortfolioCandidateGate → InvestmentDecisionEngine → PortfolioDecisionEngine con objetivos estables → salud individual para WATCH/REDUCE/EXIT.',
        'Cada decisión usa exclusivamente datos disponibles hasta esa fecha; nunca se eligen compras o ventas mirando el resultado futuro.',
        'La fecha operativa de señal es siempre la fecha de decisión solicitada; el asOfDate de los datos puede ser anterior sin desplazar la señal fuera de la ventana del replay.',
        'DAILY revisa cada sesión disponible; WEEKLY/MONTHLY/QUARTERLY reducen la frecuencia de decisión. La ejecución siempre ocurre después de la señal.',
        'Las señales conservan timingState, timingSetup, timingScore y suggestedInitialFraction; WAIT queda auditado como NO COMPRAR y READY/STRONG permanecen visibles aunque el candidato no reciba capital.',
        ...(input.researchDecisionReachTrace ? ['Research-only reach trace: AVOID incluye gate, selección Top-N informativa, oportunidades y motivo real de no asignación; la capa de oportunidades reevalúa hasta 1000 y Top-N no es necesariamente el bloqueo final. La traza no cambia órdenes ni patrimonio.'] : []),
        'Las posiciones existentes conservan auditoría causal de retorno, MFE, giveback, persistencia de deterioro y clasificación core/satélite. WATCH es explícito pero no operativo; REDUCE por giveback se reserva a satélites y requiere persistencia, MFE previo y momentum 20d no recuperado.',
        'TREND_PROTECTION_V1 es sólo diagnóstico en este replay: registra pendientes 20/60, aceleración, ruptura, protección de ganador y fallo de tesis, pero NO altera ninguna orden ni la trayectoria patrimonial baseline.',
        'Tras un ADD o un REDUCE ejecutado se reinicia la referencia MFE de la posición resultante para no mezclar el máximo de una exposición anterior con la nueva base/tramo restante.',
        'Una compra ejecutada cuenta contra el objetivo estable del activo en las decisiones posteriores; el replay no redistribuye desde cero el efectivo restante después de cada operación.',
        'ETFs comprados por el motor usan títulos enteros y la comisión MyInvestor modelada. Las posiciones iniciales son un estado contrafactual exacto en euros y pueden contener unidades fraccionarias para conservar el importe de partida solicitado.',
        'Las rotaciones competitivas 1:1 son atómicas en ejecución: si el challenger no puede comprarse realmente en la fecha común de ejecución, no se vende el incumbent ni se abre una plaza ficticia.',
        'La salud histórica de posiciones del universo usa la misma función pura classifyPositionHealth.',
        'Fondo→fondo se empareja como traspaso fiscalmente diferido cuando coincide en el mismo cambio (hipótesis sin acreditación de elegibilidad o demora real). Se conserva la base y fecha fiscales de origen, prorrateadas por importe de reembolso, en lotes separados de la entrada de mercado. La parte no diferida soporta la reserva fiscal estimada.',
        taxSettings.contextConfirmed ? 'La fiscalidad usa la escala española del ahorro y la base previa configurada.' : 'El contexto fiscal anual no está confirmado: las plusvalías imponibles reservan conservadoramente el 30%.',
        normalizedExternalCashFlows.length
          ? 'Las retiradas externas sólo consumen cash disponible; este V1 no fuerza ventas ocultas para financiar una retirada. Si no hay cash suficiente, el replay falla explícitamente.'
          : 'No se ha activado lógica de flujos externos.',
        'La trayectoria se valora en cada sesión disponible y se compara con mantener todo el capital en la cuenta remunerada.',
        input.researchDirectSelector
          ? `Modo research directo ${input.researchDirectSelector.policy}: la elección de activo proviene exclusivamente del mapa causal de selección; la ejecución, costes, impuestos, cash y NEXT_OPEN permanecen en este replay canónico.`
          : 'Selección y asignación siguen la cadena productiva CORE_ARCHITECTURE_V1.',
        'Permanece el sesgo de supervivencia del catálogo actual y no se reconstruyen cambios históricos de comercialización/disponibilidad del broker.'
      ]
    };
  }
}
