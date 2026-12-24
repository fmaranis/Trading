import type { AssetUniverseCategory, AssetUniverseItem, InvestmentInstrumentType } from './assetUniverse';
import type { AssetUniverseScanResult } from './assetUniverseScanner';
import { executionPolicyForCapital } from './adaptiveExecutionPolicy';
import { CashBenchmarkService } from './cashBenchmark';
import { brokerCommission } from './costAwareExecutionPolicy';
import { CurrentOpportunityAlertEngine, type CurrentOpportunityAlert } from './currentOpportunityAlerts';
import { EntryTimingEngine, type EntryTimingPersistenceAssessment } from './entryTiming';
import { candidateQualityAdjustment, type CandidateSelectionContext, type CandidateSelectionPolicy } from './portfolioCandidateGate';
import type { InvestmentDecisionResult } from './types';
import type { FundPosition } from './fundPortfolio';
import type { PortfolioPositionHealthSnapshot } from './portfolioPositionHealth';
import type { UserPortfolioState } from './userPortfolio';

export type PortfolioPositionAction =
  | 'HOLD'
  | 'WATCH'
  | 'ADD'
  | 'REDUCE'
  | 'EXIT'
  | 'REVIEW_TRANSFER'
  | 'DATA_MISSING';

export type OpportunityAllocationPolicy = 'LEGACY' | 'QUALITY_ALLOCATION_BRIDGE_V1';
export type ResearchOpportunityAllocationPolicy = OpportunityAllocationPolicy | 'TIMESFM_ALLOCATION_BRIDGE_V1';

export interface PortfolioExposureLine {
  category: AssetUniverseCategory;
  currentValueEur: number;
  currentWeightPct: number;
  targetValueEur: number;
  targetWeightPct: number;
  gapEur: number;
  gapPctPoints: number;
}

export interface PortfolioPositionDecision {
  id: string;
  assetId: string | null;
  label: string;
  instrumentType: InvestmentInstrumentType;
  category: AssetUniverseCategory | 'UNKNOWN';
  currentValueEur: number | null;
  action: PortfolioPositionAction;
  reason: string;
  suggestedReductionPct?: number | null;
  healthSource?: PortfolioPositionHealthSnapshot['source'] | null;
  relativeSelectionScore?: number | null;
  rotationChallengerAssetId?: string | null;
  rotationChallengerTicker?: string | null;
  rotationAdvantageScore?: number | null;
  rotationChallengerRecentStrongCount?: number | null;
  rotationChallengerPersistenceLookbackSessions?: number | null;
}

export type ContributionPositionStage = 'STARTER' | 'BUILD' | 'ROTATION_ENTRY';

export interface ContributionRecommendation {
  category: AssetUniverseCategory;
  assetId: string;
  ticker: string;
  name: string;
  instrumentType: InvestmentInstrumentType;
  amountEur: number;
  targetCategoryGapEur: number;
  opportunityLevel?: CurrentOpportunityAlert['level'];
  priorityScore?: number;
  qualityAllocationMultiplier?: number;
  currentAssetValueEur?: number;
  targetAssetValueEur?: number;
  executableTargetAssetValueEur?: number;
  timingState?: CurrentOpportunityAlert['timingState'];
  suggestedInitialFraction?: number;
  positionStage?: ContributionPositionStage;
  portfolioShareCapPct?: number;
  reason: string;
}

export interface PortfolioDecisionResult {
  currentInvestedValueEur: number;
  currentCashEur: number;
  pendingCapitalEur: number;
  totalPlannedCapitalEur: number;
  targetCashEur: number;
  deployableToAssetsEur: number;
  plannedRotationProceedsEur: number;
  maxPortfolioPositions: number;
  occupiedPortfolioPositions: number;
  availablePortfolioSlots: number;
  recommendedNewInvestmentEur: number;
  residualPlannedCashEur: number;
  exposures: PortfolioExposureLine[];
  existingPositions: PortfolioPositionDecision[];
  contributions: ContributionRecommendation[];
  warnings: string[];
  /** Opt-in research trace. Never drives ranking, sizing, execution or production decisions. */
  researchReachTrace?: {
    opportunityAssetIds: string[];
    allocatorShortlistAssetIds: string[];
    plannedContributionAssetIds: string[];
    nonFundingReasonByAssetId: Record<string, string>;
    baseDeployableToAssetsEur: number;
    availablePortfolioSlots: number;
    newMoneyAllocationAudit: {
      baseDeployableToAssetsEur: number;
      proposedContributionsEur: number | null;
      unassignedDeployableEur: number | null;
      interpretation: 'NO_ROTATION_UNASSIGNED_NOT_PROFIT' | 'ROTATION_MIXED_FLOWS_NOT_SEPARABLE';
    };
    /** Research-only current-date opportunity audit, no counterfactual orders. */
    opportunityAllocationAudit: Array<{
      assetId: string;
      ticker: string;
      name: string;
      category: AssetUniverseCategory | 'UNKNOWN';
      rankingScore: number;
      allocationPriority: number;
      level: CurrentOpportunityAlert['level'];
      timingState: CurrentOpportunityAlert['timingState'];
      suggestedInitialFraction: number;
      consensusScore: number;
      favorableVotes: number;
      momentum20Pct: number | null;
      momentum60Pct: number | null;
      momentum120Pct: number | null;
      annualizedVolatilityPct: number | null;
      excessVsCashPctPoints: number | null;
      inAllocatorShortlist: boolean;
      plannedAmountEur: number;
      fundingReason: string;
      targetGapEur: number | null;
      minimumMeaningfulGapEur: number | null;
    }>;
    newPositionDecisionLimit: number;
    bootstrapDeploymentActive: boolean;
    /**
     * Shadow-only paired opportunity costs. Descriptive price-only features, not
     * predicted returns, actionable switches or a second allocation policy.
     */
    capitalMobilityShadow?: {
      condition: 'FREE_SLOTS_NO_DEPLOYABLE_NEW_MONEY';
      comparedOpportunityCount: number;
      displayedOpportunityCount: number;
      comparedIncumbentCount: number;
      potentialPairs: Array<{
        challengerAssetId: string;
        incumbentAssetId: string;
        incumbentAction: PortfolioPositionAction;
        incumbentValueEur: number;
        sameCategory: boolean;
        sameIsin: boolean;
        relativeMomentum20PctPoints: number | null;
        relativeMomentum60PctPoints: number | null;
        relativeMomentum120PctPoints: number | null;
        relativeAnnualizedVolatilityPctPoints: number | null;
        closeReturnCorrelation60: number | null;
        alignedPriceReturnSessions: number;
        estimatedBrokerCommissionsEur: number;
        dataProvenance: { challenger: string; incumbent: string };
        taxAssessment: 'NOT_ESTIMABLE_FROM_PORTFOLIO_STATE';
        recommendation: 'NONE_RESEARCH_ONLY';
      }>;
    };
  };
}


/**
 * A stable, non-cryptographic identity for the *actual current scanner input*.
 * The digest is not a signature and does not make current Yahoo discovery PIT.
 * No portfolio state, fiscal lots or account identifiers enter this payload.
 */
export function buildH2CurrentScanIdentity(scan: AssetUniverseScanResult) {
  const candidates = scan.candidates.map(row => ({
    assetId: row.asset.assetId,
    ticker: row.asset.ticker,
    status: row.status,
    asOfDate: row.asOfDate,
    bars: row.bars,
    lastClose: row.lastClose,
    score: row.score,
    rejectionReason: row.reason ?? null,
    sourceType: row.response?.provenance?.sourceType ?? 'UNKNOWN',
    provider: row.response?.provenance?.provider ?? null,
    datasetFingerprint: row.response?.provenance?.datasetFingerprint ?? null,
    fetchedAt: row.response?.provenance?.fetchedAt ?? null,
    quoteCurrency: row.asset.currency,
    analysisCurrency: row.response?.metadata?.currency ?? null,
    fxDatasetFingerprint: row.response?.metadata?.fxDatasetFingerprint ?? null,
    fxObservationDate: row.response?.metadata?.fxObservationDate ?? null
  })).sort((a, b) => a.assetId.localeCompare(b.assetId) || a.ticker.localeCompare(b.ticker));
  const selectedAssetIds = scan.selected.map(row => row.asset.assetId);
  const discovery = scan.currentOpenDiscovery ?? null;
  // FNV-1a 64-bit is deterministic across browsers; not collision resistant.
  const digest = (value: unknown): string => {
    const payload = JSON.stringify(value);
    let hash = 0xcbf29ce484222325n;
    for (let i = 0; i < payload.length; i++) {
      hash ^= BigInt(payload.charCodeAt(i));
      hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
    }
    return `fnv64_${hash.toString(16).padStart(16, '0')}`;
  };
  return {
    schema: 'H2_CURRENT_SCAN_IDENTITY_V1' as const,
    fingerprintAlgorithm: 'FNV1A64_NON_CRYPTOGRAPHIC' as const,
    candidateSetFingerprint: digest(candidates),
    selectedSetFingerprint: digest(selectedAssetIds),
    scannedCount: scan.scanned,
    acceptedCount: scan.accepted,
    rejectedCount: scan.rejected,
    selectedAssetIds,
    // Keep individual identities for comparison of changed constituents;
    // prices are only recorded in the digest input, not exported in bulk.
    candidateIds: candidates.map(row => row.assetId),
    usdResearchCandidates: scan.candidates.filter(row => row.asset.currency === 'USD').map(row => ({
      assetId: row.asset.assetId,
      ticker: row.asset.ticker,
      quoteCurrency: 'USD' as const,
      analysisCurrency: row.response?.metadata?.currency ?? null,
      status: row.status,
      rejectedReason: row.reason ?? null,
      scannerScore: row.score,
      momentum120Pct: row.momentum120Pct,
      volatilityPct: row.annualizedVolatilityPct,
      asOfDate: row.asOfDate,
      latestValueEur: row.lastClose,
      fxObservationDate: row.response?.metadata?.fxObservationDate ?? null,
      researchOnly: true as const,
      productionAuthority: false as const
    })),
    candidateProvenance: candidates.map(row => ({
      assetId: row.assetId,
      asOfDate: row.asOfDate,
      sourceType: row.sourceType,
      provider: row.provider,
      datasetFingerprint: row.datasetFingerprint,
      fetchedAt: row.fetchedAt,
      quoteCurrency: row.quoteCurrency,
      analysisCurrency: row.analysisCurrency,
      fxDatasetFingerprint: row.fxDatasetFingerprint,
      fxObservationDate: row.fxObservationDate
    })),
    missingDatasetFingerprintCount: candidates.filter(row => row.datasetFingerprint == null).length,
    currentOpenDiscovery: discovery ? {
      attempted: discovery.attempted,
      promotedAssets: discovery.promotedAssets,
      generatedAt: discovery.generatedAt,
      error: discovery.error
    } : null,
    currentDiscoveryIsHistoricalPIT: false as const
  };
}

/**
 * H2 research-only prospective readout of the single canonical decision.
 * This does not make a second allocation decision, request future prices or
 * evaluate profitability. Consumers may export it locally only by user action.
 * Fiscal completeness is supplied independently by the user's private FIFO
 * ledger; no tax lots or acquisition prices enter this object.
 */
export function buildH2CapitalMobilityReadout(input: {
  informationDate: string;
  portfolioDecision: PortfolioDecisionResult;
  fiscalCoverageByAssetId: Record<string, 'FIFO_TRACKED' | 'UNKNOWN'>;
  scanIdentity?: ReturnType<typeof buildH2CurrentScanIdentity>;
}) {
  const reach = input.portfolioDecision.researchReachTrace;
  if (!reach) return null;
  const shadow = reach.capitalMobilityShadow;
  const pairs = (shadow?.potentialPairs ?? []).map(pair => {
    const fiscalCoverage = input.fiscalCoverageByAssetId[pair.incumbentAssetId] ?? 'UNKNOWN';
    const realOnly = pair.dataProvenance.incumbent === 'REAL'
      && pair.dataProvenance.challenger === 'REAL';
    return {
      ...pair,
      fiscalCoverage,
      sourceEligibility: realOnly ? 'REAL_ONLY' as const : 'UNVERIFIED_PROVENANCE' as const,
      netEconomicAssessment: 'NOT_ESTIMABLE' as const,
      recommendation: 'NONE_RESEARCH_ONLY' as const
    };
  });
  return {
    version: 'H2_CAPITAL_MOBILITY_READOUT_V1' as const,
    informationDate: input.informationDate,
    scanIdentity: input.scanIdentity ?? null,
    source: 'CANONICAL_DECISION_OPT_IN' as const,
    productionAuthority: false as const,
    outcomeAccessed: false as const,
    observationType: 'INSTANTANEOUS_DECISION_NOT_TRADE' as const,
    capitalCondition: shadow?.condition ?? 'NO_H2_PAIR_CONDITION',
    availablePortfolioSlots: reach.availablePortfolioSlots,
    baseDeployableToAssetsEur: reach.baseDeployableToAssetsEur,
    newMoneyAllocationAudit: reach.newMoneyAllocationAudit,
    opportunityCount: reach.opportunityAssetIds.length,
    newPositionDecisionLimit: reach.newPositionDecisionLimit,
    bootstrapDeploymentActive: reach.bootstrapDeploymentActive,
    // Same canonical opportunity ordering and allocator results; not hindsight.
    opportunityAllocationAudit: reach.opportunityAllocationAudit,
    allocatorShortlistCount: reach.allocatorShortlistAssetIds.length,
    plannedContributionCount: reach.plannedContributionAssetIds.length,
    nonFundingReasonByAssetId: reach.nonFundingReasonByAssetId,
    comparedOpportunityCount: shadow?.comparedOpportunityCount ?? 0,
    displayedOpportunityCount: shadow?.displayedOpportunityCount ?? 0,
    comparedIncumbentCount: shadow?.comparedIncumbentCount ?? 0,
    pairCount: pairs.length,
    fifoCoveredPairs: pairs.filter(pair => pair.fiscalCoverage === 'FIFO_TRACKED').length,
    realProvenancePairs: pairs.filter(pair => pair.sourceEligibility === 'REAL_ONLY').length,
    pairs,
    status: pairs.length ? 'SIGNAL_DIAGNOSTIC_ONLY' as const : 'NO_EVALUABLE_PAIRS' as const,
    netEconomicVerdict: 'N_D' as const,
    caution: 'La cobertura FIFO no acredita FX, spreads, impuestos exactos ni beneficio futuro. No autoriza rotar.'
  };
}

function instrumentType(asset?: AssetUniverseItem): InvestmentInstrumentType {
  return asset?.instrumentType ?? 'ETF_ETC';
}

function categoryMap(scan: AssetUniverseScanResult): Map<string, AssetUniverseItem> {
  const out = new Map<string, AssetUniverseItem>();
  for (const candidate of scan.candidates) {
    out.set(candidate.asset.assetId, candidate.asset);
    out.set(candidate.asset.ticker.toUpperCase(), candidate.asset);
    if (candidate.asset.isin) out.set(candidate.asset.isin.toUpperCase(), candidate.asset);
  }
  return out;
}

function fundMarketValue(fund: FundPosition, marketValues: Record<string, number | null | undefined>): number | null {
  const runtime = marketValues[fund.id];
  if (runtime != null && Number.isFinite(runtime) && runtime >= 0) return runtime;
  if (fund.currentValueEur != null && Number.isFinite(fund.currentValueEur) && fund.currentValueEur >= 0) return fund.currentValueEur;
  return null;
}

function healthFor(map: Record<string, PortfolioPositionHealthSnapshot | undefined>, ...keys: Array<string | undefined>): PortfolioPositionHealthSnapshot | undefined {
  for (const key of keys) {
    if (!key) continue;
    const found = map[key] ?? map[key.toUpperCase()];
    if (found) return found;
  }
  return undefined;
}

function opportunityLevelWeight(level: CurrentOpportunityAlert['level']): number {
  return level === 'HIGH_CONVICTION' ? 4 : level === 'GOOD_ENTRY' ? 2.5 : 1;
}

export function qualityAllocationMultiplierV1(
  reliabilityScore: number | null | undefined,
  opportunityScore: number | null | undefined
): number {
  // Reuse the already-frozen QUALITY_V1 adjustment instead of fitting another
  // coefficient after seeing the consumed ranking windows. With both source
  // scores bounded 0..100, candidateQualityAdjustment is theoretically -15..15.
  // Interpreting those points as percentage points yields a deliberately bounded
  // 0.85x..1.15x multiplier on the allocator's existing opportunity priority.
  const adjustment = candidateQualityAdjustment(reliabilityScore, opportunityScore);
  return Math.max(0.85, Math.min(1.15, 1 + adjustment / 100));
}

function opportunityPriority(
  alert: CurrentOpportunityAlert,
  allocationPolicy: ResearchOpportunityAllocationPolicy = 'LEGACY'
): number {
  const excess = Math.max(0, Math.min(25, alert.excessVsCashPctPoints ?? 0));
  const consensus = Math.max(0, alert.consensusScore);
  const volatilityPenalty = Math.max(1, (alert.annualizedVolatilityPct ?? 20) / 20);
  const legacy = (opportunityLevelWeight(alert.level) + consensus * 0.35 + excess * 0.08) / volatilityPenalty;
  return allocationPolicy === 'QUALITY_ALLOCATION_BRIDGE_V1'
    ? legacy * qualityAllocationMultiplierV1(alert.reliabilityScore, alert.opportunityScore)
    : legacy;
}

function maxOpportunityPositions(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 8 : risk === 'HIGH' ? 16 : 12;
}

function maxPortfolioPositionsForRisk(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 8 : risk === 'HIGH' ? 16 : 12;
}

function maxNewPositionsPerDecision(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 1 : risk === 'HIGH' ? 3 : 2;
}

function maxBootstrapNewPositionsPerDecision(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 2 : risk === 'HIGH' ? 5 : 4;
}

function starterPortfolioShare(risk: InvestmentDecisionResult['riskProfile'], timingState: CurrentOpportunityAlert['timingState']): number {
  if (risk === 'LOW') return timingState === 'ENTRY_READY' ? 0.02 : 0.035;
  if (risk === 'HIGH') return timingState === 'ENTRY_READY' ? 0.04 : 0.07;
  return timingState === 'ENTRY_READY' ? 0.03 : 0.05;
}

function buildPortfolioShare(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 0.06 : risk === 'HIGH' ? 0.12 : 0.08;
}

function maxAssetShare(risk: InvestmentDecisionResult['riskProfile'], level: CurrentOpportunityAlert['level']): number {
  if (risk === 'LOW') return level === 'HIGH_CONVICTION' ? 0.35 : level === 'GOOD_ENTRY' ? 0.28 : 0.20;
  if (risk === 'HIGH') return level === 'HIGH_CONVICTION' ? 0.65 : level === 'GOOD_ENTRY' ? 0.50 : 0.40;
  return level === 'HIGH_CONVICTION' ? 0.50 : level === 'GOOD_ENTRY' ? 0.40 : 0.30;
}

function maxCategoryShare(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 0.50 : risk === 'HIGH' ? 0.70 : 0.60;
}

function rotationPriorityMargin(risk: InvestmentDecisionResult['riskProfile']): number {
  return risk === 'LOW' ? 15 : risk === 'HIGH' ? 10 : 12;
}

const ROTATION_PERSISTENCE_LOOKBACK_SESSIONS = 10;
const ROTATION_MIN_PRIOR_STRONG_OBSERVATIONS = 3;
const SYSTEMIC_DISTRESS_MIN_POSITIONS = 3;
const SYSTEMIC_DISTRESS_MIN_FRACTION = 0.50;
const BOOTSTRAP_INVESTED_SHARE_THRESHOLD = 0.50;

function incumbentSelectionScore(candidate: AssetUniverseScanResult['candidates'][number] | undefined, health: PortfolioPositionHealthSnapshot | undefined): number | null {
  if (!candidate || candidate.score == null || !Number.isFinite(candidate.score)) return null;
  const consensus = Number.isFinite(health?.consensusScore) ? Number(health?.consensusScore) : 0;
  const excess = Number.isFinite(health?.excessVsCashPctPoints) ? Number(health?.excessVsCashPctPoints) : 0;
  return candidate.score + consensus * 5 + Math.max(-20, Math.min(20, excess)) * 0.5;
}

function estimatedRotationRoundTripFeeDragPct(notionalEur: number, type: InvestmentInstrumentType): number {
  if (!(notionalEur > 0) || type === 'MUTUAL_FUND') return 0;
  return brokerCommission(notionalEur) * 2 / notionalEur * 100;
}

/** Paired CLOSE-price correlation over up to 60 jointly observed returns.
 * Diagnostic only: close-to-close prices are not dividend-adjusted total returns.
 * Each joint date must precede or equal both assets' as-of dates.
 */
function researchPairedCloseCorrelation(
  scan: AssetUniverseScanResult, challengerId: string, incumbentId: string
): { correlation: number | null; sessions: number } {
  if (scan.acceptedDataset.timeframe.toLowerCase() !== '1d') return { correlation: null, sessions: 0 };
  const a = scan.acceptedDataset.assets.find(row => row.assetId === challengerId);
  const b = scan.acceptedDataset.assets.find(row => row.assetId === incumbentId);
  const ca = scan.candidates.find(row => row.asset.assetId === challengerId);
  const cb = scan.candidates.find(row => row.asset.assetId === incumbentId);
  if (!a || !b || !ca?.asOfDate || !cb?.asOfDate || !ca.asset.currency || ca.asset.currency !== cb.asset.currency) {
    return { correlation: null, sessions: 0 };
  }
  const asOf = ca.asOfDate < cb.asOfDate ? ca.asOfDate : cb.asOfDate;
  const makePrices = (
    bars: AssetUniverseScanResult['acceptedDataset']['assets'][number]['bars']
  ): Map<string, number> => new Map<string, number>(
    bars.filter(bar => bar.timestamp.slice(0, 10) <= asOf && Number.isFinite(bar.close) && bar.close > 0)
      .map((bar): [string, number] => [bar.timestamp.slice(0, 10), bar.close])
  );
  const aPrices = makePrices(a.bars), bPrices = makePrices(b.bars);
  const dates = [...aPrices.keys()].filter(date => bPrices.has(date)).sort().slice(-61);
  if (dates.length < 31) return { correlation: null, sessions: Math.max(0, dates.length - 1) };
  const ra: number[] = [], rb: number[] = [];
  for (let index = 1; index < dates.length; index++) {
    const previousA = aPrices.get(dates[index - 1])!, previousB = bPrices.get(dates[index - 1])!;
    ra.push(aPrices.get(dates[index])! / previousA - 1);
    rb.push(bPrices.get(dates[index])! / previousB - 1);
  }
  const n = ra.length, ma = ra.reduce((sum, value) => sum + value, 0) / n;
  const mb = rb.reduce((sum, value) => sum + value, 0) / n;
  let covariance = 0, varianceA = 0, varianceB = 0;
  for (let index = 0; index < n; index++) {
    const da = ra[index] - ma, db = rb[index] - mb;
    covariance += da * db; varianceA += da * da; varianceB += db * db;
  }
  const denominator = Math.sqrt(varianceA * varianceB);
  return { correlation: denominator > 1e-12 ? Math.max(-1, Math.min(1, covariance / denominator)) : null, sessions: n };
}

export class PortfolioDecisionEngine {
  static evaluate(input: {
    portfolio: UserPortfolioState;
    scan: AssetUniverseScanResult;
    decision: InvestmentDecisionResult;
    fundMarketValues?: Record<string, number | null | undefined>;
    positionHealth?: Record<string, PortfolioPositionHealthSnapshot | undefined>;
    materialDriftPctPoints?: number;
    cashBenchmarkAnnualPct?: number;
    opportunityAllocationPolicy?: ResearchOpportunityAllocationPolicy;
    candidateSelectionPolicy?: CandidateSelectionPolicy;
    candidateSelectionContext?: CandidateSelectionContext;
    /** Research-only readout of actual allocator branch decisions. Default is OFF. */
    researchReachTrace?: boolean;
  }): PortfolioDecisionResult {
    const { portfolio, scan, decision } = input;
    const materialDrift = input.materialDriftPctPoints ?? 5;
    const fundValues = input.fundMarketValues ?? {};
    const healthMap = input.positionHealth ?? {};
    const cashBenchmarkAnnualPct = input.cashBenchmarkAnnualPct ?? CashBenchmarkService.load();
    const opportunityAllocationPolicy = input.opportunityAllocationPolicy ?? 'LEGACY';
    const candidateSelectionPolicy = input.candidateSelectionPolicy ?? 'LEGACY';
    const candidateSelectionContext = input.candidateSelectionContext ?? {};
    const assets = categoryMap(scan);
    const prices = new Map(
      scan.candidates
        .filter(c => c.lastClose != null && Number.isFinite(c.lastClose) && (c.lastClose ?? 0) > 0)
        .map(c => [c.asset.ticker.toUpperCase(), Number(c.lastClose)])
    );

    const currentByCategory = new Map<AssetUniverseCategory, number>();
    const currentByAsset = new Map<string, number>();
    const existingPositions: PortfolioPositionDecision[] = [];
    const unresolvedPositions: Array<{ index: number; assetId: string | null; category: AssetUniverseCategory | 'UNKNOWN'; health?: PortfolioPositionHealthSnapshot }> = [];

    let currentInvestedValueEur = 0;

    for (const fund of portfolio.funds ?? []) {
      const asset = assets.get(fund.isin.toUpperCase()) ?? assets.get(fund.id);
      const category = asset?.category ?? (fund.category === 'GLOBAL_EQUITY' || fund.category === 'EMERGING_EQUITY' ? fund.category : 'UNKNOWN');
      const health = healthFor(healthMap, fund.id, fund.isin, asset?.assetId);
      const value = fundMarketValue(fund, fundValues) ?? health?.currentValueEur ?? null;
      if (value != null) {
        currentInvestedValueEur += value;
        if (category !== 'UNKNOWN') currentByCategory.set(category, (currentByCategory.get(category) ?? 0) + value);
        if (asset) currentByAsset.set(asset.assetId, (currentByAsset.get(asset.assetId) ?? 0) + value);
      }
      const index = existingPositions.push({
        id: fund.id,
        assetId: asset?.assetId ?? null,
        label: fund.name || fund.isin,
        instrumentType: 'MUTUAL_FUND',
        category,
        currentValueEur: value,
        action: value == null ? 'DATA_MISSING' : 'HOLD',
        reason: value == null
          ? health?.reason ?? 'Falta una valoración actual del fondo; no se fuerza una decisión usando únicamente el coste aportado.'
          : 'Pendiente de reconciliar la salud propia del activo con el objetivo de cartera.',
        suggestedReductionPct: null,
        healthSource: health?.source ?? null,
        relativeSelectionScore: null,
        rotationChallengerAssetId: null,
        rotationChallengerTicker: null,
        rotationAdvantageScore: null,
        rotationChallengerRecentStrongCount: null,
        rotationChallengerPersistenceLookbackSessions: null
      }) - 1;
      unresolvedPositions.push({ index, assetId: asset?.assetId ?? null, category, health });
    }

    for (const holding of portfolio.holdings) {
      const asset = assets.get(holding.ticker.toUpperCase());
      const category = asset?.category ?? 'UNKNOWN';
      const health = healthFor(healthMap, holding.ticker, asset?.assetId);
      const price = prices.get(holding.ticker.toUpperCase());
      const value = price != null ? holding.shares * price : health?.currentValueEur ?? null;
      if (value != null) {
        currentInvestedValueEur += value;
        if (category !== 'UNKNOWN') currentByCategory.set(category, (currentByCategory.get(category) ?? 0) + value);
        if (asset) currentByAsset.set(asset.assetId, (currentByAsset.get(asset.assetId) ?? 0) + value);
      }
      const index = existingPositions.push({
        id: holding.ticker.toUpperCase(),
        assetId: asset?.assetId ?? null,
        label: asset?.name ?? holding.ticker.toUpperCase(),
        instrumentType: instrumentType(asset),
        category,
        currentValueEur: value,
        action: value == null ? 'DATA_MISSING' : 'HOLD',
        reason: value == null
          ? health?.reason ?? 'No hay valoración REAL utilizable para integrar esta posición en el patrimonio.'
          : category === 'UNKNOWN'
            ? 'Posición valorada y vigilada individualmente; no se fuerza una categoría artificial para el asignador.'
            : 'Pendiente de reconciliar la salud propia del activo con el objetivo de cartera.',
        suggestedReductionPct: null,
        healthSource: health?.source ?? null,
        relativeSelectionScore: null,
        rotationChallengerAssetId: null,
        rotationChallengerTicker: null,
        rotationAdvantageScore: null,
        rotationChallengerRecentStrongCount: null,
        rotationChallengerPersistenceLookbackSessions: null
      }) - 1;
      unresolvedPositions.push({ index, assetId: asset?.assetId ?? null, category, health });
    }

    const hasMissingValuation = existingPositions.some(x => x.action === 'DATA_MISSING');
    const currentCashEur = Math.max(0, portfolio.cashEur);
    const pendingCapitalEur = Math.max(0, portfolio.stagedCapitalPlan?.availableEur ?? 0);
    const totalPlannedCapitalEur = currentInvestedValueEur + currentCashEur + pendingCapitalEur;
    const systemicHealthRows = unresolvedPositions
      .map(unresolved => ({ row: existingPositions[unresolved.index], health: unresolved.health }))
      .filter(item => (item.row.currentValueEur ?? 0) > 0 && Number.isFinite(item.health?.consensusScore) && Number.isFinite(item.health?.unfavorableVotes));
    const systemicDistressedCount = systemicHealthRows.filter(item =>
      (item.health?.consensusScore ?? Infinity) <= -3 && (item.health?.unfavorableVotes ?? 0) >= 3
    ).length;
    const systemicDistressFraction = systemicHealthRows.length > 0 ? systemicDistressedCount / systemicHealthRows.length : 0;
    const systemicStress = systemicDistressedCount >= SYSTEMIC_DISTRESS_MIN_POSITIONS && systemicDistressFraction >= SYSTEMIC_DISTRESS_MIN_FRACTION;
    const systemicCoreShare = starterPortfolioShare(decision.riskProfile, 'ENTRY_READY');
    const systemicCoreValueEur = totalPlannedCapitalEur * systemicCoreShare;

    const targetWeightByCategory = new Map<AssetUniverseCategory, number>();
    const preferredByCategory = new Map<AssetUniverseCategory, InvestmentDecisionResult['assets'][number]>();
    for (const recommendation of decision.assets) {
      const asset = assets.get(recommendation.assetId) ?? assets.get(recommendation.ticker.toUpperCase());
      if (!asset || recommendation.weight <= 0) continue;
      targetWeightByCategory.set(asset.category, (targetWeightByCategory.get(asset.category) ?? 0) + recommendation.weight);
      const preferred = preferredByCategory.get(asset.category);
      if (!preferred || recommendation.weight > preferred.weight) preferredByCategory.set(asset.category, recommendation);
    }

    const categories = new Set<AssetUniverseCategory>([...currentByCategory.keys(), ...targetWeightByCategory.keys()]);
    const exposures: PortfolioExposureLine[] = [...categories].map(category => {
      const currentValueEur = currentByCategory.get(category) ?? 0;
      const targetWeight = targetWeightByCategory.get(category) ?? 0;
      const targetValueEur = totalPlannedCapitalEur * targetWeight;
      const currentWeightPct = totalPlannedCapitalEur > 0 ? currentValueEur / totalPlannedCapitalEur * 100 : 0;
      const targetWeightPct = targetWeight * 100;
      return {
        category,
        currentValueEur,
        currentWeightPct,
        targetValueEur,
        targetWeightPct,
        gapEur: targetValueEur - currentValueEur,
        gapPctPoints: targetWeightPct - currentWeightPct
      };
    }).sort((a, b) => b.gapEur - a.gapEur);
    const exposureByCategory = new Map(exposures.map(x => [x.category, x]));

    const preferredIds = new Set([...preferredByCategory.values()].map(x => x.assetId));
    for (const unresolved of unresolvedPositions) {
      const row = existingPositions[unresolved.index];
      const health = unresolved.health;
      if (row.action === 'DATA_MISSING') continue;

      if (health) {
        row.healthSource = health.source;
        if (health.action === 'EXIT') {
          if (systemicStress) {
            const currentValue = Math.max(0, row.currentValueEur ?? 0);
            if (currentValue > systemicCoreValueEur + 0.01 && systemicCoreValueEur > 0) {
              const reductionPct = Math.max(0, Math.min(100, (1 - systemicCoreValueEur / currentValue) * 100));
              row.action = 'REDUCE';
              row.suggestedReductionPct = reductionPct;
              row.reason = `Estrés sistémico detectado (${systemicDistressedCount}/${systemicHealthRows.length} posiciones con consenso ≤-3 y ≥3 señales adversas). La señal individual justificaría EXIT, pero no se liquida una posición junto con media cartera. Se reduce sólo hasta el núcleo ENTRY_READY del ${(systemicCoreShare * 100).toFixed(1)}% del patrimonio; el EXIT completo volverá a exigirse cuando el deterioro deje de ser sistémico y siga siendo específico del activo. Señal individual: ${health.reason}`;
            } else {
              row.action = 'WATCH';
              row.suggestedReductionPct = null;
              row.reason = `Estrés sistémico detectado (${systemicDistressedCount}/${systemicHealthRows.length} posiciones con consenso ≤-3 y ≥3 señales adversas). La posición ya está en o por debajo del núcleo ENTRY_READY del ${(systemicCoreShare * 100).toFixed(1)}% del patrimonio, por lo que no se cristaliza un EXIT 100% durante una venta sincronizada. Se mantiene en WATCH y recuperará la gestión individual normal cuando la amplitud se normalice. Señal individual: ${health.reason}`;
            }
          } else {
            row.action = 'EXIT';
            row.reason = health.reason;
            row.suggestedReductionPct = 100;
          }
          continue;
        }
        if (health.action === 'REDUCE') {
          row.action = 'REDUCE';
          row.reason = health.reason;
          row.suggestedReductionPct = health.suggestedReductionPct ?? 50;
          continue;
        }
        if (health.action === 'WATCH') {
          row.action = 'WATCH';
          row.reason = health.reason;
          continue;
        }
        if (health.action === 'ADD') {
          const exposure = unresolved.category === 'UNKNOWN' ? undefined : exposureByCategory.get(unresolved.category);
          if (!exposure || exposure.gapPctPoints >= -materialDrift) {
            row.action = 'ADD';
            row.reason = health.reason;
          } else {
            row.action = 'HOLD';
            row.reason = `${health.reason} No se añade ahora porque la categoría ya está materialmente sobreponderada.`;
          }
          continue;
        }
        if (health.action === 'HOLD') {
          row.action = 'HOLD';
          row.reason = health.reason;
          continue;
        }
      }

      if (unresolved.category === 'UNKNOWN') {
        row.action = 'HOLD';
        row.reason = 'La posición está valorada, pero no tiene clasificación de cartera y no hay todavía una señal independiente de deterioro que justifique reducirla.';
        continue;
      }

      const exposure = exposureByCategory.get(unresolved.category);
      if (!exposure) continue;
      if (exposure.gapPctPoints < -materialDrift) {
        row.action = 'HOLD';
        row.reason = `La categoría está sobreponderada ${Math.abs(exposure.gapPctPoints).toFixed(1)} pp respecto al objetivo teórico. Es una desviación de cartera, no una señal de venta: mantener salvo deterioro confirmado por el motor de salud individual o una rotación neta claramente superior.`;
      } else if (exposure.gapPctPoints > materialDrift) {
        const asset = assets.get(row.id) ?? assets.get((portfolio.funds ?? []).find(f => f.id === row.id)?.isin?.toUpperCase() ?? '');
        if (asset && preferredIds.has(asset.assetId)) {
          row.action = 'ADD';
          row.reason = `La categoría está infraponderada ${exposure.gapPctPoints.toFixed(1)} pp y este instrumento es el candidato preferente teórico de la categoría. La aportación efectiva se decidirá por oportunidades actuales y capital disponible.`;
        } else {
          row.action = 'HOLD';
          row.reason = 'La categoría está infraponderada, pero eso no constituye por sí solo una orden de compra o venta.';
        }
      } else {
        row.action = 'HOLD';
        row.reason = `La exposición de la categoría está dentro del umbral material de ±${materialDrift.toFixed(1)} pp.`;
      }
    }

    const targetCashEur = totalPlannedCapitalEur * Math.max(0, Math.min(1, decision.cashWeight));
    const deployablePool = currentCashEur + pendingCapitalEur;
    const baseDeployableToAssetsEur = Math.max(0, deployablePool - targetCashEur);
    const opportunities = CurrentOpportunityAlertEngine.evaluate(scan, cashBenchmarkAnnualPct, candidateSelectionPolicy, candidateSelectionContext);
    const nonFundingReasons = input.researchReachTrace ? new Map<string, string>() : null;
    const researchGaps = input.researchReachTrace
      ? new Map<string, { targetGapEur: number; minimumMeaningfulGapEur: number }>() : null;
    let allocatorShortlistAssetIds: string[] = [];
    const executionPolicy = executionPolicyForCapital(totalPlannedCapitalEur);
    const heldAssetIds = new Set(currentByAsset.keys());
    const maxPortfolioPositions = maxPortfolioPositionsForRisk(decision.riskProfile);
    const occupiedPortfolioPositions = existingPositions.filter(row => (row.currentValueEur ?? 0) > 0).length;
    const availablePortfolioSlots = Math.max(0, maxPortfolioPositions - occupiedPortfolioPositions);
    const investedShareOfPlanned = totalPlannedCapitalEur > 0 ? currentInvestedValueEur / totalPlannedCapitalEur : 0;
    const bootstrapDeploymentActive =
      !hasMissingValuation
      && !systemicStress
      && availablePortfolioSlots > 0
      && investedShareOfPlanned < BOOTSTRAP_INVESTED_SHARE_THRESHOLD
      && baseDeployableToAssetsEur >= executionPolicy.minimumOrderNotionalEur - 1e-9;
    const newPositionDecisionLimit = bootstrapDeploymentActive
      ? maxBootstrapNewPositionsPerDecision(decision.riskProfile)
      : maxNewPositionsPerDecision(decision.riskProfile);

    // A full-slot competitive replacement requires evidence that the challenger was
    // already strong before today. ENTRY_STRONG remains a fast entry-timing signal for
    // ordinary cash/new-slot entries, but one isolated STRONG is not enough to evict an
    // incumbent. During broad systemic distress the engine does not churn one stressed
    // incumbent into another asset; health protection takes precedence until breadth normalizes.
    const rotationPersistenceByAsset = new Map<string, EntryTimingPersistenceAssessment>();
    const rotationChallengers = availablePortfolioSlots === 0 && !systemicStress
      ? opportunities
        .filter(alert => !heldAssetIds.has(alert.assetId) && alert.timingState === 'ENTRY_STRONG' && alert.consensusScore >= 3 && alert.favorableVotes >= 4)
        .filter(alert => {
          const persistence = EntryTimingEngine.assessRecentPersistence(
            scan,
            alert.assetId,
            cashBenchmarkAnnualPct,
            ROTATION_PERSISTENCE_LOOKBACK_SESSIONS
          );
          rotationPersistenceByAsset.set(alert.assetId, persistence);
          return persistence.observedSessions >= ROTATION_PERSISTENCE_LOOKBACK_SESSIONS
            && persistence.strongCount >= ROTATION_MIN_PRIOR_STRONG_OBSERVATIONS;
        })
        .sort((a, b) => b.rankingScore - a.rankingScore)
      : [];
    const rotationIncumbents = unresolvedPositions
      .map(unresolved => {
        const row = existingPositions[unresolved.index];
        const candidate = unresolved.assetId ? scan.candidates.find(c => c.asset.assetId === unresolved.assetId) : undefined;
        const score = incumbentSelectionScore(candidate, unresolved.health);
        row.relativeSelectionScore = score;
        return { unresolved, row, score };
      })
      .filter(item => item.row.currentValueEur != null && (item.row.currentValueEur ?? 0) > 0 && item.score != null && (
        item.row.action === 'WATCH' ||
        (item.row.action === 'HOLD' && (item.unresolved.health?.consensusScore ?? 99) <= 0)
      ))
      .sort((a, b) => (a.score ?? Infinity) - (b.score ?? Infinity));

    let plannedRotationProceedsEur = 0;
    let rotationActions = 0;
    const rotationChallengerIds = new Set<string>();
    const rotationRestoreByChallenger = new Map<string, {
      row: PortfolioPositionDecision;
      action: PortfolioPositionAction;
      reason: string;
      suggestedReductionPct: number | null | undefined;
      proceedsEur: number;
    }>();
    outerRotation:
    for (const challenger of rotationChallengers) {
      for (const incumbent of rotationIncumbents) {
        if (rotationActions >= 1) break outerRotation;
        const currentValue = incumbent.row.currentValueEur ?? 0;
        if (currentValue < executionPolicy.minimumOrderNotionalEur - 1e-9) continue;
        const incumbentExcess = incumbent.unresolved.health?.excessVsCashPctPoints ?? 0;
        const challengerExcess = challenger.excessVsCashPctPoints ?? -Infinity;
        const feeDrag = estimatedRotationRoundTripFeeDragPct(currentValue, incumbent.row.instrumentType);
        const advantageScore = challenger.rankingScore - (incumbent.score ?? challenger.rankingScore);
        const requiredExcessMargin = Math.max(2, feeDrag * 2);
        if (advantageScore < rotationPriorityMargin(decision.riskProfile) - 1e-9) continue;
        if (!(challengerExcess >= incumbentExcess + requiredExcessMargin)) continue;
        const persistence = rotationPersistenceByAsset.get(challenger.assetId);
        if (!persistence) continue;

        rotationRestoreByChallenger.set(challenger.assetId, {
          row: incumbent.row,
          action: incumbent.row.action,
          reason: incumbent.row.reason,
          suggestedReductionPct: incumbent.row.suggestedReductionPct,
          proceedsEur: currentValue
        });
        incumbent.row.action = 'EXIT';
        incumbent.row.suggestedReductionPct = 100;
        incumbent.row.rotationChallengerAssetId = challenger.assetId;
        incumbent.row.rotationChallengerTicker = challenger.ticker;
        incumbent.row.rotationAdvantageScore = advantageScore;
        incumbent.row.rotationChallengerRecentStrongCount = persistence.strongCount;
        incumbent.row.rotationChallengerPersistenceLookbackSessions = persistence.lookbackSessions;
        incumbent.row.reason = `Rotación competitiva persistente 1:1: ${challenger.ticker} aparece como ENTRY_STRONG hoy y ya había sido ENTRY_STRONG ${persistence.strongCount}/${persistence.lookbackSessions} sesiones previas. Además supera claramente a esta posición (${advantageScore.toFixed(1)} puntos de ranking; ventaja frente a cash ${challengerExcess.toFixed(1)} pp vs ${incumbentExcess.toFixed(1)} pp). La cartera está llena, por lo que se libera realmente esta plaza antes de introducir el challenger. Coste ETF ida/vuelta estimado ~${feeDrag.toFixed(2)}% antes de fiscalidad. Un STRONG aislado no puede expulsar un incumbent.`;
        plannedRotationProceedsEur += currentValue;
        rotationChallengerIds.add(challenger.assetId);
        rotationActions++;
      }
    }

    let deployableToAssetsEur = baseDeployableToAssetsEur + plannedRotationProceedsEur;
    const effectiveNewSlots = availablePortfolioSlots + rotationActions;

    let contributions: ContributionRecommendation[] = [];
    if (!hasMissingValuation && deployableToAssetsEur > 0.01 && opportunities.length > 0) {
      const existingOpportunities = opportunities.filter(alert => heldAssetIds.has(alert.assetId));
      const newOpportunities = opportunities.filter(alert => !heldAssetIds.has(alert.assetId));
      const shortlistLimit = maxOpportunityPositions(decision.riskProfile);
      const shortlist = [...existingOpportunities, ...newOpportunities]
        .filter((alert, index, all) => all.findIndex(other => other.assetId === alert.assetId) === index)
        .sort((a, b) => {
          const rotationDelta = Number(rotationChallengerIds.has(b.assetId)) - Number(rotationChallengerIds.has(a.assetId));
          if (rotationDelta) return rotationDelta;
          if (opportunityAllocationPolicy === 'TIMESFM_ALLOCATION_BRIDGE_V1') {
            const aRank = a.timesFmRelativeRankPosition ?? Number.POSITIVE_INFINITY;
            const bRank = b.timesFmRelativeRankPosition ?? Number.POSITIVE_INFINITY;
            return aRank - bRank || b.rankingScore - a.rankingScore || a.assetId.localeCompare(b.assetId);
          }
          return b.rankingScore - a.rankingScore;
        })
        .slice(0, Math.max(shortlistLimit, existingOpportunities.length));
      if (input.researchReachTrace) allocatorShortlistAssetIds = shortlist.map(alert => alert.assetId);
      const priorities = shortlist.map(alert => ({
        alert,
        priority: opportunityPriority(alert, opportunityAllocationPolicy),
        qualityMultiplier: opportunityAllocationPolicy === 'QUALITY_ALLOCATION_BRIDGE_V1'
          ? qualityAllocationMultiplierV1(alert.reliabilityScore, alert.opportunityScore)
          : 1
      }));
      const totalPriority = priorities.reduce((sum, row) => sum + Math.max(0.01, row.priority), 0);
      const currentOpportunityValueEur = shortlist.reduce((sum, alert) => sum + Math.max(0, currentByAsset.get(alert.assetId) ?? 0), 0);
      const stableOpportunityPoolEur = deployableToAssetsEur + currentOpportunityValueEur;
      const categoryAdded = new Map<AssetUniverseCategory, number>();
      const categoryLimit = totalPlannedCapitalEur * maxCategoryShare(decision.riskProfile);
      let allocatedBaseEur = 0;
      let allocatedRotationEur = 0;
      let newPositionsAllocated = 0;
      const newPositionBudget = Math.min(effectiveNewSlots, newPositionDecisionLimit);

      const allocated = priorities.map<ContributionRecommendation | null>(({ alert, priority, qualityMultiplier }) => {
        const reject = (reason: string): null => { nonFundingReasons?.set(alert.assetId, reason); return null; };
        const asset = assets.get(alert.assetId) ?? assets.get(alert.ticker.toUpperCase());
        if (!asset) return reject('CATALOG_ASSET_UNAVAILABLE');
        const currentAssetValueEur = Math.max(0, currentByAsset.get(alert.assetId) ?? 0);
        const isExisting = currentAssetValueEur > 0.01;
        const isRotationEntry = rotationChallengerIds.has(alert.assetId);
        if (!isExisting && newPositionsAllocated >= newPositionBudget) return reject(availablePortfolioSlots === 0 && !isRotationEntry ? 'NO_PORTFOLIO_SLOT' : 'NEW_POSITION_DECISION_BUDGET');
        if (!isExisting && availablePortfolioSlots === 0 && !isRotationEntry) return reject('NO_PORTFOLIO_SLOT');

        const rawTargetValueEur = stableOpportunityPoolEur * Math.max(0.01, priority) / totalPriority;
        const assetCapValueEur = stableOpportunityPoolEur * maxAssetShare(decision.riskProfile, alert.level);
        const targetAssetValueEur = Math.max(0, Math.min(rawTargetValueEur, assetCapValueEur));
        const suggestedInitialFraction = Math.max(0, Math.min(1, alert.suggestedInitialFraction));
        const timingAuthorizedTargetEur = targetAssetValueEur * suggestedInitialFraction;
        const starterShare = starterPortfolioShare(decision.riskProfile, alert.timingState);
        const starterCapValueEur = totalPlannedCapitalEur * starterShare;
        const assetHealth = healthFor(healthMap, alert.assetId, alert.ticker, asset.isin);
        const confirmedBuild = isExisting
          && alert.timingState === 'ENTRY_STRONG'
          && assetHealth?.action === 'ADD'
          && currentAssetValueEur >= starterCapValueEur * 0.80;
        const portfolioShareCap = confirmedBuild ? buildPortfolioShare(decision.riskProfile) : starterShare;
        const portfolioCapValueEur = totalPlannedCapitalEur * portfolioShareCap;
        const executableTargetAssetValueEur = Math.max(0, Math.min(timingAuthorizedTargetEur, portfolioCapValueEur));
        const targetGapEur = Math.max(0, executableTargetAssetValueEur - currentAssetValueEur);
        const candidate = scan.candidates.find(row => row.asset.assetId === alert.assetId);
        const lastClose = candidate?.lastClose ?? null;
        const wholeShareFloorEur = instrumentType(asset) === 'ETF_ETC' && lastClose != null && lastClose > 0
          ? lastClose + brokerCommission(lastClose)
          : 0;
        const minimumMeaningfulGapEur = Math.max(executionPolicy.minimumOrderNotionalEur, wholeShareFloorEur);
        researchGaps?.set(alert.assetId, { targetGapEur, minimumMeaningfulGapEur });
        if (targetGapEur < minimumMeaningfulGapEur - 1e-9) return reject('BELOW_MINIMUM_ORDER_GAP');

        const alreadyInCategory = currentByCategory.get(asset.category) ?? 0;
        const alreadyAdded = categoryAdded.get(asset.category) ?? 0;
        const categoryCapacity = Math.max(0, categoryLimit - alreadyInCategory - alreadyAdded);
        const remainingBase = Math.max(0, baseDeployableToAssetsEur - allocatedBaseEur);
        const remainingRotation = Math.max(0, plannedRotationProceedsEur - allocatedRotationEur);
        const availableForRow = isRotationEntry ? remainingBase + remainingRotation : remainingBase;
        const amountEur = Math.max(0, Math.min(targetGapEur, categoryCapacity, availableForRow));
        if (amountEur < minimumMeaningfulGapEur - 1e-9) return reject(
          categoryCapacity < minimumMeaningfulGapEur - 1e-9
            ? 'CATEGORY_CAPACITY'
            : availableForRow < minimumMeaningfulGapEur - 1e-9
              ? 'NO_AVAILABLE_CAPITAL_FOR_ORDER'
              : 'BELOW_MINIMUM_ORDER_AFTER_CAPS'
        );

        const baseUse = Math.min(amountEur, remainingBase);
        allocatedBaseEur += baseUse;
        if (isRotationEntry) allocatedRotationEur += Math.max(0, amountEur - baseUse);
        categoryAdded.set(asset.category, alreadyAdded + amountEur);
        if (!isExisting) newPositionsAllocated++;
        const theoreticalGap = exposureByCategory.get(asset.category)?.gapEur ?? 0;
        const positionStage: ContributionPositionStage = isRotationEntry
          ? 'ROTATION_ENTRY'
          : confirmedBuild
            ? 'BUILD'
            : 'STARTER';
        return {
          category: asset.category,
          assetId: alert.assetId,
          ticker: alert.ticker,
          name: alert.name,
          instrumentType: instrumentType(asset),
          amountEur,
          targetCategoryGapEur: theoreticalGap,
          opportunityLevel: alert.level,
          priorityScore: priority,
          qualityAllocationMultiplier: qualityMultiplier,
          currentAssetValueEur,
          targetAssetValueEur,
          executableTargetAssetValueEur,
          timingState: alert.timingState,
          suggestedInitialFraction,
          positionStage,
          portfolioShareCapPct: portfolioShareCap * 100,
          reason: `${positionStage === 'ROTATION_ENTRY' ? 'Entrada por rotación persistente' : positionStage === 'BUILD' ? 'Construcción confirmada' : 'Starter'}: ${alert.level === 'HIGH_CONVICTION' ? 'ALTA CONVICCIÓN' : alert.level === 'GOOD_ENTRY' ? 'buena oportunidad' : 'entrada válida'}, consenso ${alert.consensusScore >= 0 ? '+' : ''}${alert.consensusScore}, ${alert.favorableVotes}/5 favorables y ${alert.excessVsCashPctPoints?.toFixed(1) ?? 'N/D'} pp frente a cash. Prioridad de asignación ${opportunityAllocationPolicy === 'QUALITY_ALLOCATION_BRIDGE_V1' ? `QUALITY ×${qualityMultiplier.toFixed(3)}` : opportunityAllocationPolicy === 'TIMESFM_ALLOCATION_BRIDGE_V1' ? `TIMESFM rank #${alert.timesFmRelativeRankPosition ?? 'N/D'} · sizing LEGACY` : 'LEGACY'}. Objetivo estratégico ${targetAssetValueEur.toFixed(2)} €; timing ${alert.timingState} autoriza hasta ${(suggestedInitialFraction * 100).toFixed(0)}%, pero la etapa ${positionStage} limita la posición al ${portfolioShareCap * 100}% del patrimonio (${portfolioCapValueEur.toFixed(2)} €). Ya hay ${currentAssetValueEur.toFixed(2)} €; orden pendiente ${amountEur.toFixed(2)} €.`
        };
      });
      contributions = allocated.filter((row): row is ContributionRecommendation => row != null);
    }

    // A full-slot rotation is only valid if the paired challenger itself received an
    // executable contribution. Otherwise restore the incumbent and do not treat the
    // theoretical sale proceeds as deployable capital.
    for (const [challengerAssetId, restore] of rotationRestoreByChallenger) {
      const pairedContribution = contributions.find(row => row.assetId === challengerAssetId && row.positionStage === 'ROTATION_ENTRY');
      if (pairedContribution) continue;
      restore.row.action = restore.action;
      restore.row.reason = restore.reason;
      restore.row.suggestedReductionPct = restore.suggestedReductionPct;
      restore.row.rotationChallengerAssetId = null;
      restore.row.rotationChallengerTicker = null;
      restore.row.rotationAdvantageScore = null;
      restore.row.rotationChallengerRecentStrongCount = null;
      restore.row.rotationChallengerPersistenceLookbackSessions = null;
      plannedRotationProceedsEur = Math.max(0, plannedRotationProceedsEur - restore.proceedsEur);
      rotationActions = Math.max(0, rotationActions - 1);
      rotationChallengerIds.delete(challengerAssetId);
    }
    deployableToAssetsEur = baseDeployableToAssetsEur + plannedRotationProceedsEur;

    // No-opportunity means no operational new-money order. Theoretical target gaps remain
    // visible in exposures, but they must never be converted into a fallback purchase.
    contributions.sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0) || b.amountEur - a.amountEur);
    const recommendedNewInvestmentEur = contributions.reduce((sum, row) => sum + row.amountEur, 0);
    const residualPlannedCashEur = Math.max(0, deployablePool + plannedRotationProceedsEur - recommendedNewInvestmentEur);
    const warnings: string[] = [];
    if (hasMissingValuation) warnings.push('Hay posiciones sin valoración REAL utilizable: se bloquea temporalmente la asignación de capital nuevo para no calcular el patrimonio como si esas posiciones valieran cero.');
    if (systemicStress) warnings.push(`Estrés sistémico de cartera: ${systemicDistressedCount}/${systemicHealthRows.length} posiciones observadas tienen consenso ≤-3 y ≥3 señales adversas. Los EXIT estructurales se convierten temporalmente en WATCH o REDUCE hasta el núcleo ENTRY_READY (${(systemicCoreShare * 100).toFixed(1)}%); se bloquea la rotación competitiva mientras persista esta amplitud.`);
    if (exposures.some(x => x.gapEur < -0.01)) warnings.push('Una sobreponderación por sí sola NO genera una venta. REDUCE/EXIT proceden de salud o de una rotación challenger/incumbent con ventaja material; nunca de peso aislado.');
    if (existingPositions.some(x => x.category === 'UNKNOWN' && x.currentValueEur != null)) warnings.push('Hay posiciones fuera del universo clasificado que se valoran y vigilan individualmente; no se inventa una categoría para forzar su peso objetivo.');
    warnings.push(`Cartera dinámica: máximo ${maxPortfolioPositions} plazas para riesgo ${decision.riskProfile}; ocupadas ${occupiedPortfolioPositions}, libres ${availablePortfolioSlots}. Nuevas plazas por evaluación: máximo ${newPositionDecisionLimit}.`);
    if (bootstrapDeploymentActive) warnings.push(`Despliegue inicial diversificado activo: la cartera está ${(investedShareOfPlanned * 100).toFixed(1)}% invertida (<${(BOOTSTRAP_INVESTED_SHARE_THRESHOLD * 100).toFixed(0)}%). Se amplía sólo el número de starters simultáneos; no cambian los caps individuales, el cash objetivo, consenso, timing, costes ni límites de categoría.`);
    warnings.push(`Sizing por etapas: ENTRY_READY/ENTRY_STRONG abren starters pequeños; en riesgo ${decision.riskProfile} los caps son ${(starterPortfolioShare(decision.riskProfile, 'ENTRY_READY') * 100).toFixed(1)}% / ${(starterPortfolioShare(decision.riskProfile, 'ENTRY_STRONG') * 100).toFixed(1)}%. Sólo una posición ya confirmada como ADD y todavía ENTRY_STRONG puede construir hasta ${(buildPortfolioShare(decision.riskProfile) * 100).toFixed(1)}%.`);
    warnings.push(`Persistencia de rotación: un challenger que quiera expulsar un incumbent debe ser ENTRY_STRONG hoy y haber sido ENTRY_STRONG al menos ${ROTATION_MIN_PRIOR_STRONG_OBSERVATIONS} veces en las ${ROTATION_PERSISTENCE_LOOKBACK_SESSIONS} sesiones previas. Esta exigencia no se aplica a entradas normales con cash/plaza libre.`);
    if (rotationActions > 0) warnings.push(`Rotación competitiva persistente 1:1 activa: ${rotationActions} incumbent(s) liberan realmente su plaza para challenger(s) con fuerza reciente repetida y ventaja material. Proceeds teóricos liberados: ${plannedRotationProceedsEur.toFixed(2)} €; la ejecución real sigue sujeta a comisión, fiscalidad y efectivo realmente obtenido.`);
    if (opportunities.length > 0) warnings.push(`La asignación efectiva usa oportunidades que pasan cash + consenso + timing. El 25%/50% sigue siendo techo por timing, pero ya no obliga a construir una posición grande: starter/build y plazas de cartera añaden límites más estrictos.`);
    else warnings.push('No hay oportunidades actuales que pasen el gate: no se genera ninguna compra fallback. Los pesos teóricos quedan sólo como diagnóstico.');
    if (candidateSelectionPolicy === 'TIMESFM_RELATIVE_RANK_V1') warnings.push('TIMESFM_RELATIVE_RANK_V1 research-only: TimesFM sólo reordena oportunidades que ya pasaron REAL + cash + consenso BUY + timing. El allocator, sizing, cash, caps, costes, fiscalidad y reglas de rotación permanecen sin cambios. La producción sigue LEGACY.');
    if (opportunityAllocationPolicy === 'QUALITY_ALLOCATION_BRIDGE_V1') warnings.push('QUALITY_ALLOCATION_BRIDGE_V1 research-only: la corrección QUALITY_V1 congelada modula ±15% como máximo la prioridad relativa entre oportunidades ya elegibles. No altera cash, consenso, timing, slots, starter/build, caps, rotaciones ni hard gates; producción sigue LEGACY.');
    if (opportunityAllocationPolicy === 'TIMESFM_ALLOCATION_BRIDGE_V1') warnings.push('TIMESFM_ALLOCATION_BRIDGE_V1 post-hoc research-only: TimesFM decide sólo el orden en que oportunidades ya elegibles consumen slots/capital escaso. La fórmula LEGACY de prioridad económica sigue calculando target/sizing; no cambian cash, gates, starter/build, caps, costes, fiscalidad ni producción.');

    // A FREE portfolio slot is not deployable cash. Current production rotation
    // runs only when all slots are occupied; the shadow asks whether a challenger
    // competes with ALREADY INVESTED capital even while slots remain free.
    // Never converts an observation into an EXIT or a proposed BUY.
    const capitalMobilityShadow = input.researchReachTrace
      && !hasMissingValuation && !systemicStress
      && availablePortfolioSlots > 0 && currentInvestedValueEur > 0
      && baseDeployableToAssetsEur < executionPolicy.minimumOrderNotionalEur
      && opportunities.some(alert => !heldAssetIds.has(alert.assetId))
      ? (() => {
        const challengers = opportunities.filter(alert => !heldAssetIds.has(alert.assetId));
        const shown = challengers.slice(0, maxOpportunityPositions(decision.riskProfile));
        const incumbents = existingPositions.filter(row =>
          row.assetId != null && (row.currentValueEur ?? 0) > 0
          && (row.action === 'HOLD' || row.action === 'WATCH')
        );
        const candidateById = new Map(scan.candidates.map(row => [row.asset.assetId, row]));
        const datasetById = new Map(scan.acceptedDataset.assets.map(row => [row.assetId, row]));
        const spread = (challengerValue: number | null, incumbentValue: number | null): number | null =>
          challengerValue != null && incumbentValue != null
            && Number.isFinite(challengerValue) && Number.isFinite(incumbentValue)
            ? challengerValue - incumbentValue : null;
        const potentialPairs = shown.flatMap(challenger => incumbents.flatMap(incumbent => {
          const candidateA = candidateById.get(challenger.assetId);
          const candidateB = candidateById.get(incumbent.assetId!);
          if (!candidateA || !candidateB) return [];
          const correlation = researchPairedCloseCorrelation(scan, challenger.assetId, incumbent.assetId!);
          const incumbentValue = incumbent.currentValueEur ?? 0;
          const sellFee = incumbent.instrumentType === 'MUTUAL_FUND' ? 0 : brokerCommission(incumbentValue);
          const buyFee = instrumentType(candidateA.asset) === 'MUTUAL_FUND' ? 0 : brokerCommission(incumbentValue);
          return [{
            challengerAssetId: challenger.assetId,
            incumbentAssetId: incumbent.assetId!,
            incumbentAction: incumbent.action,
            incumbentValueEur: incumbentValue,
            sameCategory: candidateA.asset.category === candidateB.asset.category,
            sameIsin: Boolean(candidateA.asset.isin && candidateA.asset.isin === candidateB.asset.isin),
            relativeMomentum20PctPoints: spread(candidateA.momentum20Pct, candidateB.momentum20Pct),
            relativeMomentum60PctPoints: spread(candidateA.momentum60Pct, candidateB.momentum60Pct),
            relativeMomentum120PctPoints: spread(candidateA.momentum120Pct, candidateB.momentum120Pct),
            relativeAnnualizedVolatilityPctPoints: spread(candidateA.annualizedVolatilityPct, candidateB.annualizedVolatilityPct),
            closeReturnCorrelation60: correlation.correlation,
            alignedPriceReturnSessions: correlation.sessions,
            estimatedBrokerCommissionsEur: sellFee + buyFee,
            dataProvenance: {
              challenger: datasetById.get(challenger.assetId)?.provenance?.sourceType ?? 'UNKNOWN',
              incumbent: datasetById.get(incumbent.assetId!)?.provenance?.sourceType ?? 'UNKNOWN'
            },
            taxAssessment: 'NOT_ESTIMABLE_FROM_PORTFOLIO_STATE' as const,
            recommendation: 'NONE_RESEARCH_ONLY' as const
          }];
        }));
        return {
          condition: 'FREE_SLOTS_NO_DEPLOYABLE_NEW_MONEY' as const,
          comparedOpportunityCount: challengers.length,
          displayedOpportunityCount: shown.length,
          comparedIncumbentCount: incumbents.length,
          potentialPairs
        };
      })()
      : undefined;

    const researchReachTrace = input.researchReachTrace ? {
      opportunityAssetIds: opportunities.map(alert => alert.assetId),
      allocatorShortlistAssetIds,
      plannedContributionAssetIds: contributions.map(row => row.assetId),
      nonFundingReasonByAssetId: Object.fromEntries(opportunities
        .filter(alert => !contributions.some(row => row.assetId === alert.assetId))
        .map(alert => [alert.assetId, nonFundingReasons?.get(alert.assetId)
          ?? (hasMissingValuation ? 'PORTFOLIO_VALUATION_MISSING'
            : deployableToAssetsEur <= 0.01 ? 'NO_DEPLOYABLE_CAPITAL'
              : !allocatorShortlistAssetIds.includes(alert.assetId) ? 'OUTSIDE_ALLOCATOR_SHORTLIST'
                : 'NON_FUNDED_REASON_UNAVAILABLE')])),
      baseDeployableToAssetsEur,
      availablePortfolioSlots,
      // Only attribute unused new money if there are NO rotation proceeds:
      // otherwise the current result merges new and recycled capital.
      newMoneyAllocationAudit: {
        baseDeployableToAssetsEur,
        proposedContributionsEur: plannedRotationProceedsEur <= 0.01 ? recommendedNewInvestmentEur : null,
        unassignedDeployableEur: plannedRotationProceedsEur <= 0.01
          ? Math.max(0, baseDeployableToAssetsEur - recommendedNewInvestmentEur) : null,
        interpretation: plannedRotationProceedsEur <= 0.01
          ? 'NO_ROTATION_UNASSIGNED_NOT_PROFIT' as const
          : 'ROTATION_MIXED_FLOWS_NOT_SEPARABLE' as const
      },
      newPositionDecisionLimit,
      bootstrapDeploymentActive,
      opportunityAllocationAudit: opportunities.map(alert => {
        const contribution = contributions.find(row => row.assetId === alert.assetId);
        const candidate = assets.get(alert.assetId) ?? assets.get(alert.ticker.toUpperCase());
        const gap = researchGaps?.get(alert.assetId);
        return {
          assetId: alert.assetId,
          ticker: alert.ticker,
          name: alert.name,
          category: candidate?.category ?? 'UNKNOWN' as const,
          rankingScore: alert.rankingScore,
          allocationPriority: opportunityPriority(alert, opportunityAllocationPolicy),
          level: alert.level,
          timingState: alert.timingState,
          suggestedInitialFraction: alert.suggestedInitialFraction,
          consensusScore: alert.consensusScore,
          favorableVotes: alert.favorableVotes,
          momentum20Pct: alert.momentum20Pct,
          momentum60Pct: alert.momentum60Pct,
          momentum120Pct: alert.momentum120Pct,
          annualizedVolatilityPct: alert.annualizedVolatilityPct,
          excessVsCashPctPoints: alert.excessVsCashPctPoints,
          inAllocatorShortlist: allocatorShortlistAssetIds.includes(alert.assetId),
          plannedAmountEur: contribution?.amountEur ?? 0,
          fundingReason: contribution ? 'PLANNED_CONTRIBUTION'
            : nonFundingReasons?.get(alert.assetId) ?? 'NOT_FUNDED_REASON_UNAVAILABLE',
          targetGapEur: gap?.targetGapEur ?? null,
          minimumMeaningfulGapEur: gap?.minimumMeaningfulGapEur ?? null
        };
      }),
      ...(capitalMobilityShadow ? { capitalMobilityShadow } : {})
    } : undefined;

    return {
      currentInvestedValueEur,
      currentCashEur,
      pendingCapitalEur,
      totalPlannedCapitalEur,
      targetCashEur,
      deployableToAssetsEur,
      plannedRotationProceedsEur,
      maxPortfolioPositions,
      occupiedPortfolioPositions,
      availablePortfolioSlots,
      recommendedNewInvestmentEur,
      residualPlannedCashEur,
      exposures,
      existingPositions,
      contributions,
      warnings,
      ...(researchReachTrace ? { researchReachTrace } : {})
    };
  }
}
