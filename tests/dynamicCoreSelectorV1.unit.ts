import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectDynamicCoreV1, DYNAMIC_CORE_SELECTOR_V1 } from '../src/investment/decision/dynamicCoreSelector';
import { applyCoreArchitectureV1, type PortfolioEvaluationInput } from '../src/investment/decision/portfolioCoreGatePolicy';
import type { PortfolioDecisionResult } from '../src/investment/decision/portfolioDecisionEngine';

const vanguard = {
  assetId: 'FUND_VANGUARD_GLOBAL', ticker: 'IE00B03HD191', isin: 'IE00B03HD191',
  name: 'Vanguard Global Stock Index Fund EUR Acc', category: 'GLOBAL_EQUITY', currency: 'EUR',
  instrumentType: 'MUTUAL_FUND'
} as const;
const eunl = {
  assetId: 'EUNL', ticker: 'EUNL.DE', isin: 'IE00B4L5Y983',
  name: 'iShares Core MSCI World UCITS ETF', category: 'GLOBAL_EQUITY', currency: 'EUR'
} as const;

function candidate(asset: typeof vanguard | typeof eunl, score: number, healthy = true) {
  return {
    asset,
    status: 'ACCEPTED' as const,
    bars: 300,
    asOfDate: '2026-01-01',
    lastClose: 100,
    momentum20Pct: healthy ? 5 : -12,
    momentum60Pct: healthy ? 8 : -15,
    momentum120Pct: healthy ? 12 : -20,
    annualizedVolatilityPct: 15,
    maxDrawdownPct: healthy ? 10 : 35,
    score
  };
}

function causalBars(healthy: boolean) {
  return Array.from({ length: 300 }, (_, i) => {
    const close = healthy ? 70 + i * 0.10 : 130 - i * 0.10;
    return {
      timestamp: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
      open: close,
      high: close * 1.001,
      low: close * 0.999,
      close
    };
  });
}

function input(rows: Array<ReturnType<typeof candidate>>): PortfolioEvaluationInput {
  const acceptedAssets = rows.map(row => ({
    assetId: row.asset.assetId,
    ticker: row.asset.ticker,
    name: row.asset.name,
    bars: causalBars((row.momentum120Pct ?? 0) >= 0)
  }));
  return {
    portfolio: { cashEur: 0, holdings: [], funds: [], updatedAt: '2026-01-01T00:00:00Z' },
    scan: {
      scanned: rows.length, accepted: rows.length, rejected: 0, rejectionCounts: {}, selected: [], candidates: rows,
      dataset: { timeframe: '1d', assets: acceptedAssets }, acceptedDataset: { timeframe: '1d', assets: acceptedAssets }
    },
    decision: {
      generatedAt: '2026-01-01T00:00:00Z', asOfDate: '2026-01-01', dataAgeDays: 0, currency: 'EUR', capitalEur: 10_000,
      riskProfile: 'MEDIUM', horizonYears: 3, marketRegime: 'BULL_LOW_VOL', regimeTrendPct: 10, regimeVolatilityPct: 15,
      confidence: 'HIGH', confidenceScore: 90, recommendedMethod: 'RISK_PARITY_ERC', cashWeight: 0.05, cashAmountEur: 500,
      assets: [], portfolioDatasetFingerprint: 'TEST', evidence: 'REAL_ONLY', warnings: [], summary: 'test', methodology: []
    },
    fundMarketValues: {}, positionHealth: {}, cashBenchmarkAnnualPct: 2
  } as unknown as PortfolioEvaluationInput;
}

function markHealth(scenario: PortfolioEvaluationInput, assetId: string, action: 'HOLD' | 'WATCH' | 'EXIT'): PortfolioEvaluationInput {
  scenario.positionHealth = {
    ...(scenario.positionHealth ?? {}),
    [assetId]: { action } as any
  };
  return scenario;
}

function result(existingCore?: 'EUNL' | 'FUND_VANGUARD_GLOBAL'): PortfolioDecisionResult {
  const existingPositions = existingCore ? [{
    id: existingCore,
    assetId: existingCore,
    label: existingCore === 'EUNL' ? eunl.name : vanguard.name,
    instrumentType: existingCore === 'EUNL' ? 'ETF_ETC' as const : 'MUTUAL_FUND' as const,
    category: 'GLOBAL_EQUITY' as const,
    currentValueEur: 8_000,
    action: 'HOLD' as const,
    reason: 'incumbent core'
  }] : [];
  return {
    currentInvestedValueEur: existingCore ? 8_000 : 0,
    currentCashEur: existingCore ? 2_000 : 10_000,
    pendingCapitalEur: 0,
    totalPlannedCapitalEur: 10_000,
    targetCashEur: existingCore ? 2_000 : 10_000,
    deployableToAssetsEur: 0,
    plannedRotationProceedsEur: 0,
    maxPortfolioPositions: 12,
    occupiedPortfolioPositions: existingPositions.length,
    availablePortfolioSlots: 12 - existingPositions.length,
    recommendedNewInvestmentEur: 0,
    residualPlannedCashEur: existingCore ? 2_000 : 10_000,
    exposures: [], existingPositions, contributions: [], warnings: []
  } as PortfolioDecisionResult;
}

// No incumbent: the best causal score wins. Vanguard being first in the old
// product-priority list must have zero effect on the result.
{
  const selection = selectDynamicCoreV1(
    input([candidate(vanguard, 10), candidate(eunl, 35)]),
    result()
  );
  assert.equal(selection.version, DYNAMIC_CORE_SELECTOR_V1);
  assert.equal(selection.selectedAssetId, 'EUNL');
  assert.equal(selection.incumbentState, 'NONE');
  assert.equal(selection.reason, 'BEST_HEALTHY_CORE');
}

// Reverse the evidence and the chosen core reverses as well: no hard-coded asset.
{
  const selection = selectDynamicCoreV1(
    input([candidate(vanguard, 40), candidate(eunl, 10)]),
    result()
  );
  assert.equal(selection.selectedAssetId, 'FUND_VANGUARD_GLOBAL');
}

// Inertia: a healthy incumbent remains the core even if another product scores
// higher today. This prevents performance chasing and needless taxable turnover.
{
  const selection = selectDynamicCoreV1(
    input([candidate(vanguard, 80), candidate(eunl, 10)]),
    result('EUNL')
  );
  assert.equal(selection.selectedAssetId, 'EUNL');
  assert.equal(selection.reason, 'HEALTHY_INCUMBENT_INERTIA');
  assert.equal(selection.incumbentHealthy, true);
  assert.equal(selection.incumbentState, 'HEALTHY');
}

// Missing evidence is never treated as proof of deterioration. Even with a
// healthy alternative available, an incumbent whose own series is unavailable
// cannot be structurally transferred.
{
  const scenario = input([candidate(vanguard, 80), candidate(eunl, 10)]);
  scenario.scan.acceptedDataset.assets = scenario.scan.acceptedDataset.assets.filter(row => row.assetId !== 'EUNL');
  const selection = selectDynamicCoreV1(scenario, result('EUNL'));
  assert.equal(selection.selectedAssetId, null);
  assert.equal(selection.incumbentHealthy, null);
  assert.equal(selection.incumbentState, 'UNKNOWN');
  assert.equal(selection.reason, 'INCUMBENT_EVIDENCE_INSUFFICIENT');
}

// Failing the fresh-money/cash gate is only DEGRADED. A healthy alternative does
// not trigger a product switch unless independent position-health has reached EXIT.
{
  const scenario = markHealth(input([candidate(vanguard, 30, true), candidate(eunl, -20, false)]), 'EUNL', 'WATCH');
  const selection = selectDynamicCoreV1(scenario, result('EUNL'));
  assert.equal(selection.selectedAssetId, null);
  assert.equal(selection.incumbentHealthy, false);
  assert.equal(selection.incumbentState, 'DEGRADED');
  assert.equal(selection.reason, 'DEGRADED_INCUMBENT_HOLD');
  const next = applyCoreArchitectureV1(scenario, result('EUNL'));
  const incumbent = next.existingPositions.find(row => row.assetId === 'EUNL')!;
  assert.equal(incumbent.action, 'HOLD');
  assert.equal(next.contributions.length, 0);
}

// A genuinely BROKEN incumbent is not protected forever: when a healthier broad
// global alternative exists it becomes the structural replacement.
{
  const scenario = markHealth(input([candidate(vanguard, 30, true), candidate(eunl, -20, false)]), 'EUNL', 'EXIT');
  const selection = selectDynamicCoreV1(scenario, result('EUNL'));
  assert.equal(selection.selectedAssetId, 'FUND_VANGUARD_GLOBAL');
  assert.equal(selection.reason, 'REPLACE_UNHEALTHY_INCUMBENT');
  assert.equal(selection.incumbentHealthy, false);
  assert.equal(selection.incumbentState, 'BROKEN');
}

// Without an incumbent, every unhealthy core may legitimately leave fresh money
// undeployed. This does not authorize liquidation of an already-held core.
{
  const selection = selectDynamicCoreV1(
    input([candidate(vanguard, -10, false), candidate(eunl, -20, false)]),
    result()
  );
  assert.equal(selection.selected, null);
  assert.equal(selection.reason, 'NO_HEALTHY_CORE');
}

// BROKEN is a relative core-selection event, never a default market exit. If all
// cores are weak but Vanguard ranks above the incumbent, rotate to Vanguard as
// the best available core instead of sending the portfolio to cash.
{
  const scenario = markHealth(input([candidate(vanguard, -10, false), candidate(eunl, -20, false)]), 'EUNL', 'EXIT');
  const selection = selectDynamicCoreV1(scenario, result('EUNL'));
  assert.equal(selection.selectedAssetId, 'FUND_VANGUARD_GLOBAL');
  assert.equal(selection.incumbentState, 'BROKEN');
  assert.equal(selection.reason, 'REPLACE_UNHEALTHY_INCUMBENT');

  const next = applyCoreArchitectureV1(scenario, result('EUNL'));
  const incumbent = next.existingPositions.find(row => row.assetId === 'EUNL')!;
  const replacement = next.contributions.find(row => row.assetId === 'FUND_VANGUARD_GLOBAL')!;
  assert.equal(incumbent.action, 'EXIT');
  assert.equal(incumbent.rotationChallengerAssetId, 'FUND_VANGUARD_GLOBAL');
  assert.ok(replacement);
  assert.equal(replacement.positionStage, 'ROTATION_ENTRY');
  assert.ok(incumbent.reason.includes('aunque no supera el filtro de salud'));
  assert.ok(replacement.reason.includes('aunque no supera el filtro de salud'));
}

// If the incumbent is itself the best of a bad set, a late reactive EXIT is
// cancelled. The motor stays invested and does not create a cash-exit plan.
{
  const scenario = markHealth(input([candidate(vanguard, -20, false), candidate(eunl, -10, false)]), 'EUNL', 'EXIT');
  const base = result('EUNL');
  base.existingPositions[0].action = 'EXIT';
  const selection = selectDynamicCoreV1(scenario, base);
  assert.equal(selection.selectedAssetId, null);
  assert.equal(selection.incumbentState, 'BROKEN');
  assert.equal(selection.reason, 'DEGRADED_INCUMBENT_HOLD');

  const next = applyCoreArchitectureV1(scenario, base);
  const incumbent = next.existingPositions.find(row => row.assetId === 'EUNL')!;
  assert.equal(incumbent.action, 'HOLD');
  assert.equal(incumbent.rotationChallengerAssetId, null);
  assert.doesNotMatch(incumbent.reason, /STRUCTURAL_CASH_EXIT/);
  assert.equal(next.contributions.length, 0);
}

// Integration: structural transfer is explicit and atomic; it is not swallowed
// by the short-term core protection layer.
{
  const scenario = markHealth(input([candidate(vanguard, 30, true), candidate(eunl, -20, false)]), 'EUNL', 'EXIT');
  const base = result('EUNL');
  const next = applyCoreArchitectureV1(scenario, base);
  const incumbent = next.existingPositions.find(row => row.assetId === 'EUNL')!;
  const replacement = next.contributions.find(row => row.assetId === 'FUND_VANGUARD_GLOBAL')!;
  assert.equal(incumbent.action, 'EXIT');
  assert.equal(incumbent.rotationChallengerAssetId, 'FUND_VANGUARD_GLOBAL');
  assert.match(incumbent.reason, /DYNAMIC_CORE_SELECTOR_V1:STRUCTURAL_TRANSFER/);
  assert.ok(replacement);
  assert.equal(replacement.positionStage, 'ROTATION_ENTRY');
}

// Persistence contract: the progressive UI deliberately serializes a compact
// result shape, so the core audit must also ride on signal.auditExtensions; this
// is the channel preserved by the JSON exporter and later merged by the worker.
{
  const source = readFileSync(new URL('../src/investment/decision/replayRotationPolicyExperiment.ts', import.meta.url), 'utf8');
  assert.match(source, /result\.coreSelectionAudit\s*=\s*coreSelectionAudit/);
  assert.match(source, /auditCarrier\.auditExtensions\s*=\s*\{/);
  assert.match(source, /coreSelectionAudit:\s*coreSelectionAudit\.map/);
  assert.match(source, /incumbentState:\s*selection\.incumbentState/);
}

console.log('dynamicCoreSelectorV1.unit: PASS');

// Document actual current behavior, NOT a new policy. The weak fallback
// intended for structural transfer also reaches the residual-cash top-up,
// because the architecture tests selected presence rather than healthy.
{
  const scenario = markHealth(input([candidate(vanguard,-10,false),candidate(eunl,-20,false)]),'EUNL','EXIT');
  const base = result('EUNL'); // 8,000 incumbent + 2,000 existing cash.
  const snapshot = selectDynamicCoreV1(scenario,base);
  assert.equal(snapshot.candidateScores.find(x=>x.assetId===snapshot.selectedAssetId)?.healthy,false);
  const actual = applyCoreArchitectureV1(scenario,base);
  const dest=actual.contributions.find(x=>x.assetId==='FUND_VANGUARD_GLOBAL')!;
  assert.match(dest.reason,/STRUCTURAL_TRANSFER/);
  assert.match(dest.reason,/CORE_TOP_UP/);
  assert.match(dest.reason,/aunque no supera el filtro de salud/);
  assert.equal(dest.amountEur,9500);
  assert.equal(actual.residualPlannedCashEur,500);
}
console.log('NAV142 weak replacement + residual cash: observed existing policy, no promotion or change');

// NAV154 — characterize current portfolio-alert vs canonical structural policy.
// This is an observed synthetic boundary, NOT an assertion that the alert is an
// executable plan or a change to the established decision policy.
{
  const { applyStrategicCoreAlertProtection, planManagementEvents, portfolioDailyRows } = await import('../server/portfolioManagementAlerts');
  const { formatTelegramPortfolioDailyMessages } = await import('../server/telegramNotifier');
  const scenarios = [
    { name: 'healthy core, tactical exit', rows: [candidate(vanguard,30,true),candidate(eunl,20,true)], expected: 'HOLD' },
    { name: 'degraded core remains best', rows: [candidate(vanguard,-20,false),candidate(eunl,-10,false)], expected: 'HOLD' },
    { name: 'structural replacement available', rows: [candidate(vanguard,30,true),candidate(eunl,-20,false)], expected: 'EXIT' }
  ] as const;
  for (const fixture of scenarios) {
    const scenario = markHealth(input([...fixture.rows]), 'EUNL', 'EXIT');
    const base = result('EUNL');
    base.existingPositions[0].action='EXIT';
    const canonical=applyCoreArchitectureV1(scenario,base);
    const current=canonical.existingPositions.find(row=>row.assetId==='EUNL')!;
    assert.equal(current.action,fixture.expected,fixture.name);
    if (fixture.expected==='EXIT') {
      assert.equal(current.rotationChallengerAssetId,'FUND_VANGUARD_GLOBAL');
      assert.match(current.reason,/STRUCTURAL_TRANSFER/);
    } else assert.equal(current.rotationChallengerAssetId,null);
    const portfolio={cashEur:2000,holdings:[{ticker:'EUNL.DE',shares:80}],funds:[],updatedAt:'2026-01-01T00:00:00Z'};
    const source={key:'EUNL.DE',tickerOrIsin:'EUNL.DE',label:'Synthetic core',action:'EXIT',reason:'Synthetic tactical health',suggestedReductionPct:100,source:'UNIVERSE_SCAN',currentUnitPrice:100,currentValueEur:8000} as import('../src/investment/decision/portfolioPositionHealth').PortfolioPositionHealthSnapshot;
    const health={positions:[source],byKey:{'EUNL.DE':source},generatedAt:'2026-01-01T00:00:00Z',warnings:[]};
    applyStrategicCoreAlertProtection(health,scenario.scan,portfolio);
    assert.equal(health.positions[0].action,'WATCH',fixture.name);
    assert.equal(health.positions[0].suggestedReductionPct,null);
    assert.equal(planManagementEvents(health.positions,{}).actionEvents[0].action,'WATCH');
    const formatted=formatTelegramPortfolioDailyMessages({localDate:'2026-01-01',marketDate:'2026-01-01',rows:portfolioDailyRows(health.positions),totalPositions:1})[0].text;
    assert.match(formatted,/VIGILAR/);
    assert.doesNotMatch(formatted,/SEÑAL DE SALIDA/);
    console.log(`NAV154 ${fixture.name}: health alert WATCH; canonical ${current.action}; destination ${current.rotationChallengerAssetId??'none'}`);
  }
}
