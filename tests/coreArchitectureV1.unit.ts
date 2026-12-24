import assert from 'node:assert/strict';
import {
  applyCoreArchitectureV1,
  applyCoreGateV1,
  evaluatePortfolioDecision,
  CORE_ARCHITECTURE_V1_LIMITS,
  type PortfolioEvaluationInput
} from '../src/investment/decision/portfolioCoreGatePolicy';
import { portfolioAssetRole } from '../src/investment/decision/portfolioAssetRole';
import { applyStrategicCoreShortTermProtection } from '../src/investment/decision/strategicCorePolicy';
import { PortfolioDecisionEngine, type PortfolioDecisionResult } from '../src/investment/decision/portfolioDecisionEngine';
import {
  DYNAMIC_MARKET_SHORTLIST_TARGET,
  FIXED_PRODUCT_UNIVERSE_FORBIDDEN,
  PRODUCT_MARKET_UNIVERSE_MODE
} from '../src/investment/decision/portfolioDiscoveryUniverse';

// Permanent product invariant: the app searches/ranks the current market and 64
// is the dynamic shortlist target, never a fixed whitelist of instrument names.
assert.equal(PRODUCT_MARKET_UNIVERSE_MODE, 'DYNAMIC_CURRENT_DISCOVERY');
assert.equal(DYNAMIC_MARKET_SHORTLIST_TARGET, 64);
assert.equal(FIXED_PRODUCT_UNIVERSE_FORBIDDEN, true);

const coreAsset = {
  assetId: 'FUND_VANGUARD_GLOBAL', ticker: 'IE00B03HD191', isin: 'IE00B03HD191',
  name: 'Vanguard Global Stock Index Fund EUR Acc', category: 'GLOBAL_EQUITY', currency: 'EUR',
  instrumentType: 'MUTUAL_FUND'
} as const;
const usAsset = {
  assetId: 'SXR8', ticker: 'SXR8.DE', isin: 'IE00B5BMR087',
  name: 'iShares Core S&P 500 UCITS ETF', category: 'US_EQUITY', currency: 'EUR'
} as const;
const stockAsset = {
  assetId: 'EQ_ASML', ticker: 'ASML.AS', name: 'ASML Holding', category: 'SEMICONDUCTORS', currency: 'EUR'
} as const;

function causalBars() {
  return Array.from({ length: 300 }, (_, i) => {
    const close = 70 + i * 0.10;
    return {
      timestamp: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
      open: close,
      high: close * 1.001,
      low: close * 0.999,
      close
    };
  });
}

function input(riskProfile: 'LOW' | 'MEDIUM' | 'HIGH' = 'MEDIUM'): PortfolioEvaluationInput {
  const assets = [coreAsset, usAsset, stockAsset];
  const acceptedAssets = assets.map(asset => ({
    assetId: asset.assetId,
    ticker: asset.ticker,
    name: asset.name,
    bars: causalBars()
  }));
  return {
    portfolio: { cashEur: 0, holdings: [], funds: [], updatedAt: '2026-01-01T00:00:00Z' },
    scan: {
      scanned: 3, accepted: 3, rejected: 0, rejectionCounts: {},
      selected: [],
      candidates: assets.map(asset => ({ asset, status: 'ACCEPTED', bars: 300, asOfDate: '2026-01-01', lastClose: 100, momentum20Pct: 5, momentum60Pct: 8, momentum120Pct: 12, annualizedVolatilityPct: 15, maxDrawdownPct: 10, score: 10 })),
      dataset: { timeframe: '1d', assets: acceptedAssets },
      acceptedDataset: { timeframe: '1d', assets: acceptedAssets }
    },
    decision: {
      generatedAt: '2026-01-01T00:00:00Z', asOfDate: '2026-01-01', dataAgeDays: 0, currency: 'EUR', capitalEur: 10_000,
      riskProfile, horizonYears: 3, marketRegime: 'BULL_LOW_VOL', regimeTrendPct: 10, regimeVolatilityPct: 15,
      confidence: 'HIGH', confidenceScore: 90, recommendedMethod: 'RISK_PARITY_ERC', cashWeight: 0.05, cashAmountEur: 500,
      assets: [], portfolioDatasetFingerprint: 'TEST', evidence: 'REAL_ONLY', warnings: [], summary: 'test', methodology: []
    },
    fundMarketValues: {}, positionHealth: {}, cashBenchmarkAnnualPct: 2
  } as unknown as PortfolioEvaluationInput;
}

function result(overrides: Partial<PortfolioDecisionResult> = {}): PortfolioDecisionResult {
  return {
    currentInvestedValueEur: 0,
    currentCashEur: 10_000,
    pendingCapitalEur: 0,
    totalPlannedCapitalEur: 10_000,
    targetCashEur: 10_000,
    deployableToAssetsEur: 0,
    plannedRotationProceedsEur: 0,
    maxPortfolioPositions: 12,
    occupiedPortfolioPositions: 0,
    availablePortfolioSlots: 12,
    recommendedNewInvestmentEur: 0,
    residualPlannedCashEur: 10_000,
    exposures: [],
    existingPositions: [],
    contributions: [],
    warnings: [],
    ...overrides
  };
}

// The structural core is global broad-market exposure. US500 is a tilt/sleeve,
// not an untouchable substitute for the whole world portfolio.
assert.equal(portfolioAssetRole(coreAsset), 'STRATEGIC_GROWTH_CORE');
assert.equal(portfolioAssetRole(usAsset), 'DIVERSIFIED_SLEEVE');

// Tactical health is still observable for the core, but cannot authorize a sale.
const protectedHealth = applyStrategicCoreShortTermProtection(coreAsset.assetId, {
  key: coreAsset.assetId, label: coreAsset.name, tickerOrIsin: coreAsset.ticker,
  action: 'EXIT', reason: 'Deterioro estructural fuerte', source: 'UNIVERSE_SCAN', currency: 'EUR',
  currentUnitPrice: 100, currentValueEur: 8_000, consensusScore: -5, favorableVotes: 0, unfavorableVotes: 5,
  structuralDowntrend: true, excessVsCashPctPoints: -10, suggestedReductionPct: 100
});
assert.equal(protectedHealth.action, 'WATCH');
assert.equal(protectedHealth.suggestedReductionPct, null);
assert.match(protectedHealth.reason, /STRATEGIC_CORE_HOLD_V1/);

// CORE_ARCHITECTURE_V1 independently blocks an EXIT emitted by the baseline
// portfolio engine and removes its tactical challenger while the incumbent is healthy.
{
  const base = result({
    currentInvestedValueEur: 8_000, currentCashEur: 0, totalPlannedCapitalEur: 8_000,
    targetCashEur: 0, residualPlannedCashEur: 0, occupiedPortfolioPositions: 1, availablePortfolioSlots: 11,
    existingPositions: [{
      id: coreAsset.assetId, assetId: coreAsset.assetId, label: coreAsset.name, instrumentType: 'MUTUAL_FUND', category: 'GLOBAL_EQUITY',
      currentValueEur: 8_000, action: 'EXIT', reason: 'baseline EXIT', suggestedReductionPct: 100,
      rotationChallengerAssetId: usAsset.assetId, rotationChallengerTicker: usAsset.ticker
    }],
    contributions: [{
      category: 'US_EQUITY', assetId: usAsset.assetId, ticker: usAsset.ticker, name: usAsset.name, instrumentType: 'ETF_ETC',
      amountEur: 8_000, targetCategoryGapEur: 8_000, positionStage: 'ROTATION_ENTRY', reason: 'baseline rotation'
    }],
    recommendedNewInvestmentEur: 8_000, plannedRotationProceedsEur: 8_000, deployableToAssetsEur: 8_000
  });
  const next = applyCoreArchitectureV1(input(), base);
  assert.equal(next.existingPositions[0].action, 'HOLD');
  assert.equal(next.existingPositions[0].rotationChallengerAssetId, null);
  assert.equal(next.contributions.some(row => row.assetId === usAsset.assetId), false);
}

// Idle money is deployed to the healthy structural core selected causally; only
// the explicit operational reserve remains cash. For MEDIUM that reserve is 5%.
{
  const next = applyCoreArchitectureV1(input('MEDIUM'), result());
  const core = next.contributions.find(row => row.assetId === coreAsset.assetId);
  assert.ok(core);
  assert.equal(Number(core!.amountEur.toFixed(2)), 9_500);
  assert.equal(Number(next.residualPlannedCashEur.toFixed(2)), 500);
  assert.equal(CORE_ARCHITECTURE_V1_LIMITS.MEDIUM.operationalCashReserveShare, 0.05);
}

// Fresh non-core exposure cannot exceed the profile budget. Existing exposure is
// not force-sold just because it is near the cap.
{
  const base = result({
    currentInvestedValueEur: 2_000, currentCashEur: 8_000,
    existingPositions: [{
      id: usAsset.assetId, assetId: usAsset.assetId, label: usAsset.name, instrumentType: 'ETF_ETC', category: 'US_EQUITY',
      currentValueEur: 2_000, action: 'HOLD', reason: 'hold'
    }],
    contributions: [{
      category: 'SEMICONDUCTORS', assetId: stockAsset.assetId, ticker: stockAsset.ticker, name: stockAsset.name, instrumentType: 'ETF_ETC',
      amountEur: 1_000, targetCategoryGapEur: 1_000, positionStage: 'STARTER', priorityScore: 100, reason: 'alpha'
    }],
    recommendedNewInvestmentEur: 1_000,
    residualPlannedCashEur: 7_000,
    deployableToAssetsEur: 1_000,
    occupiedPortfolioPositions: 1,
    availablePortfolioSlots: 11
  });
  const next = applyCoreArchitectureV1(input('MEDIUM'), base);
  const alpha = next.contributions.find(row => row.assetId === stockAsset.assetId);
  assert.ok(alpha);
  assert.equal(Number(alpha!.amountEur.toFixed(2)), 500); // 25% of 10k less existing 2k sleeve.
}

// A non-core sale returns to the healthy structural core selected for that date
// instead of leaving the proceeds in cash. The pair remains atomic in replay/live.
{
  const base = result({
    currentInvestedValueEur: 10_000, currentCashEur: 0, targetCashEur: 0, residualPlannedCashEur: 0,
    occupiedPortfolioPositions: 2, availablePortfolioSlots: 10,
    existingPositions: [
      { id: coreAsset.assetId, assetId: coreAsset.assetId, label: coreAsset.name, instrumentType: 'MUTUAL_FUND', category: 'GLOBAL_EQUITY', currentValueEur: 8_000, action: 'HOLD', reason: 'core hold' },
      { id: usAsset.assetId, assetId: usAsset.assetId, label: usAsset.name, instrumentType: 'ETF_ETC', category: 'US_EQUITY', currentValueEur: 2_000, action: 'EXIT', reason: 'tilt exit', suggestedReductionPct: 100 }
    ]
  });
  const next = applyCoreArchitectureV1(input('MEDIUM'), base);
  const sale = next.existingPositions.find(row => row.assetId === usAsset.assetId)!;
  const coreContribution = next.contributions.find(row => row.assetId === coreAsset.assetId)!;
  assert.equal(sale.rotationChallengerAssetId, coreAsset.assetId);
  assert.equal(coreContribution.positionStage, 'ROTATION_ENTRY');
  assert.equal(Number(coreContribution.amountEur.toFixed(2)), 2_000);
}

// Compare the live wrapper with the legacy replay composition on identical inputs.
// Synthetic deterministic fixtures test wiring, not investment performance.
for (const riskProfile of ['LOW', 'MEDIUM', 'HIGH'] as const) {
  for (const cashEur of [0, 1000, 10000]) {
    const fixture = input(riskProfile);
    fixture.portfolio.cashEur = cashEur;
    const replayInput = structuredClone(fixture);
    const replayBaseline = PortfolioDecisionEngine.evaluate(replayInput);
    const replayGate = applyCoreGateV1(replayInput, replayBaseline);
    const expectedGatedSnapshot = structuredClone(replayGate);
    const replayDecision = applyCoreArchitectureV1(replayInput, replayGate);
    const liveDecision = evaluatePortfolioDecision(structuredClone(fixture));
    assert.deepEqual(liveDecision, replayDecision, `live/replay policy parity: ${riskProfile}/${cashEur}`);
    const gateCounters = { KEEP: 0, CORE: 0, CHALLENGER: 0 };
    const architectureCounters = { protectedCoreSales: 0, cappedNonCoreContributions: 0, salesReturnedToCore: 0, coreTopUps: 0 };
    let observed = 0;
    const audited = evaluatePortfolioDecision(structuredClone(fixture), {
      gateCounters, architectureCounters,
      onGated: (_input, gated) => {
        observed++;
        assert.deepEqual(gated, expectedGatedSnapshot);
      }
    });
    assert.equal(observed, 1);
    assert.deepEqual(audited, liveDecision, 'audit must not alter canonical decision');
  }
}
console.log('coreArchitectureV1.unit: PASS');
