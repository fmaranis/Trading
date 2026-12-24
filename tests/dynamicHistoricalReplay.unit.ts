import assert from 'node:assert/strict';
import { HistoricalMarketDataService } from '../src/investment/data/marketData/historicalMarketDataService';
import { AssetUniverseScanner } from '../src/investment/decision/assetUniverseScanner';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import { runDynamicReplayWithRotationExperiment } from '../src/investment/decision/replayRotationPolicyExperiment';
import { PortfolioDecisionEngine } from '../src/investment/decision/portfolioDecisionEngine';
import { applyCoreGateV1, applyCoreArchitectureV1 } from '../src/investment/decision/portfolioCoreGatePolicy';
import type { AssetUniverseItem } from '../src/investment/decision/assetUniverse';
import type { MultiAssetDataset } from '../src/investment/portfolioBacktesting/types';

function dateAt(i: number): string { return new Date(Date.UTC(2020, 0, 1 + i)).toISOString(); }
function riskBars(futureShock = false) {
  let price = 50;
  return Array.from({ length: 1050 }, (_, i) => {
    const drift = i < 550 ? 0.0015 : i < 660 ? -0.008 : i < 780 ? 0.0012 : 0.00045;
    price *= 1 + drift + Math.sin(i / 19) * 0.00025;
    if (futureShock && i > 850) price *= 1.004;
    return { timestamp: dateAt(i), open: price * 0.999, high: price * 1.003, low: price * 0.997, close: price, volume: 1000 + i };
  });
}
function defensiveBars() {
  let price = 90;
  return Array.from({ length: 1050 }, (_, i) => {
    price *= 1.00012 + Math.sin(i / 31) * 0.00008;
    return { timestamp: dateAt(i), open: price * 0.9998, high: price * 1.0005, low: price * 0.9995, close: price, volume: 900 + i };
  });
}

const catalog: AssetUniverseItem[] = [
  { assetId: 'RISK', ticker: 'RISK.DE', name: 'Risk Asset', category: 'GLOBAL_EQUITY', currency: 'EUR', instrumentType: 'ETF_ETC' },
  { assetId: 'DEF', ticker: 'DEF.DE', name: 'Defensive Asset', category: 'GOV_BONDS', currency: 'EUR', instrumentType: 'ETF_ETC', defensive: true }
];
function dataset(futureShock = false, bars = 1050): MultiAssetDataset {
  return {
    timeframe: '1d',
    assets: [
      { assetId: 'RISK', ticker: 'RISK.DE', name: 'Risk Asset', currency: 'EUR', bars: riskBars(futureShock).slice(0, bars), provenance: { sourceType: 'REAL', provider: 'test', symbol: 'RISK.DE', isReproducible: true, datasetFingerprint: futureShock ? 'risk-future-shock' : 'risk-base' } },
      { assetId: 'DEF', ticker: 'DEF.DE', name: 'Defensive Asset', currency: 'EUR', bars: defensiveBars().slice(0, bars), provenance: { sourceType: 'REAL', provider: 'test', symbol: 'DEF.DE', isReproducible: true, datasetFingerprint: 'def-base' } }
    ]
  };
}

const startDate = dateAt(400).slice(0, 10);
const base = DynamicHistoricalReplayEngine.run({
  dataset: dataset(false),
  catalog,
  startDate,
  frequency: 'MONTHLY',
  initialCapitalEur: 10_000,
  riskProfile: 'MEDIUM',
  horizonYears: 3,
  cashBenchmarkAnnualPct: 2.5,
  minimumBars: 252
});

assert.ok(base.decisions > 10, 'dynamic replay must revisit the portfolio repeatedly');
assert.ok(base.signals.some(signal => (signal.action === 'BUY' || signal.action === 'ADD') && signal.executed), 'the rising regime should produce at least one executable buy/add signal');
assert.ok(base.signals.some(signal => (signal.action === 'REDUCE' || signal.action === 'EXIT') && signal.executed), 'the engineered structural collapse should produce an executable reduce/exit signal');
assert.ok(base.signals.filter(signal => signal.action === 'REDUCE' || signal.action === 'EXIT').every(signal => signal.structuralDowntrend && (signal.unfavorableVotes ?? 0) >= 3), 'sell-side signals require structural deterioration plus several adverse votes');
assert.ok(base.signals.filter(signal => signal.executed).every(signal => signal.executionDate != null && signal.executionDate > signal.signalDate), 'every trade must execute strictly after the information date');
assert.ok(base.startDate >= startDate, 'reported replay start must never precede the requested start date');
assert.ok(base.signals.every(signal => signal.signalDate >= startDate), 'no signal may be dated before the requested replay boundary');
assert.ok(base.equityPath.every(point => point.date >= startDate), 'equity path must never contain points before the requested replay boundary');
assert.ok(Number.isFinite(base.finalValueEur));
assert.ok(Number.isFinite(base.allCashFinalEur));
assert.ok(base.staticBuyHoldFinalEur != null && Number.isFinite(base.staticBuyHoldFinalEur));
assert.ok(base.totalFeesEur >= 0);
assert.ok(base.totalEstimatedTaxEur >= 0, 'tax friction must be explicitly accounted for');
assert.ok(base.totalTransferredEur >= 0, 'tax-deferred fund transfer accounting must be explicit even when the test has no funds');
assert.ok(base.cashInterestEur >= 0);
assert.ok(base.equityPath.length > base.decisions, 'portfolio equity must be valued on a denser session path than decision dates');
assert.ok(base.equityPath.every(point => Number.isFinite(point.equityEur) && Number.isFinite(point.cashBenchmarkEur)), 'every chart point must carry portfolio and cash benchmark values');
assert.ok(base.events.every(event => Number.isFinite(event.amountEur) && event.feeEur >= 0 && event.taxEur >= 0), 'operation ledger must expose finite amounts, fees and taxes');

const timingSignals = base.signals.filter(signal => signal.timingState != null);
assert.ok(timingSignals.length > 0, 'replay audit must retain Entry Timing observations inside chronological signals');
assert.equal(
  base.timingStateCounts.WAIT + base.timingStateCounts.ENTRY_READY + base.timingStateCounts.ENTRY_STRONG,
  timingSignals.length,
  'timing state counts must reconcile exactly with timing-aware signals'
);
assert.ok(base.signals.filter(signal => signal.action === 'BUY' || signal.action === 'ADD').every(signal => signal.timingState === 'ENTRY_READY' || signal.timingState === 'ENTRY_STRONG'), 'every funded new-money BUY/ADD must expose the timing state that authorized it');
for (const signal of timingSignals) {
  assert.ok(Number.isFinite(signal.timingScore), 'every timing-aware signal must retain its causal timing score');
  assert.ok(signal.timingSetup != null, 'every timing-aware signal must retain its setup');
  if (signal.timingState === 'WAIT') assert.equal(signal.suggestedInitialFraction, 0, 'WAIT must authorize zero initial fraction');
  if (signal.timingState === 'ENTRY_READY') assert.equal(signal.suggestedInitialFraction, 0.25, 'ENTRY_READY must retain the 25% tranche');
  if (signal.timingState === 'ENTRY_STRONG') assert.equal(signal.suggestedInitialFraction, 0.50, 'ENTRY_STRONG must retain the 50% tranche');
}
assert.deepEqual(base.deploymentHorizons.map(item => item.sessionsFromStart), [1, 5, 20, 60], 'deployment audit must expose the canonical 1/5/20/60-session horizons');
for (const horizon of base.deploymentHorizons) {
  if (horizon.date == null) continue;
  assert.equal(horizon.date, base.equityPath[horizon.sessionsFromStart]?.date, 'deployment horizon date must mean sessions elapsed from replay start, not array position including start as session one');
  assert.ok((horizon.netCommittedEur ?? -1) >= 0, 'net committed capital must be non-negative');
  assert.ok((horizon.netCommittedPctOfInitialCapital ?? -1) >= 0, 'committed percentage must be non-negative');
  assert.ok((horizon.investedMarketValueEur ?? -1) >= 0, 'market value invested must be non-negative');
  assert.ok((horizon.investedPctOfEquity ?? -1) >= 0, 'invested share of equity must be non-negative');
}

const daily = DynamicHistoricalReplayEngine.run({
  dataset: dataset(false, 560),
  catalog,
  startDate,
  frequency: 'DAILY',
  initialCapitalEur: 10_000,
  riskProfile: 'MEDIUM',
  horizonYears: 3,
  cashBenchmarkAnnualPct: 2.5,
  minimumBars: 252
});
const monthlySameWindow = DynamicHistoricalReplayEngine.run({
  dataset: dataset(false, 560),
  catalog,
  startDate,
  frequency: 'MONTHLY',
  initialCapitalEur: 10_000,
  riskProfile: 'MEDIUM',
  horizonYears: 3,
  cashBenchmarkAnnualPct: 2.5,
  minimumBars: 252
});
assert.equal(daily.frequency, 'DAILY');
assert.ok(daily.decisions > monthlySameWindow.decisions, 'DAILY mode must genuinely re-evaluate more often than MONTHLY mode');
assert.ok(daily.equityPath.length >= daily.decisions, 'DAILY replay must still provide a coherent session-valued equity path');
assert.ok(daily.signals.every(signal => signal.signalDate >= startDate), 'DAILY signals must respect the requested replay boundary');
assert.ok(monthlySameWindow.signals.every(signal => signal.signalDate >= startDate), 'MONTHLY signals must respect the requested replay boundary');

const shocked = DynamicHistoricalReplayEngine.run({
  dataset: dataset(true),
  catalog,
  startDate,
  frequency: 'MONTHLY',
  initialCapitalEur: 10_000,
  riskProfile: 'MEDIUM',
  horizonYears: 3,
  cashBenchmarkAnnualPct: 2.5,
  minimumBars: 252
});
const isolationCutoff = dateAt(820).slice(0, 10);
const before = (result: typeof base) => result.signals
  .filter(signal => signal.signalDate <= isolationCutoff)
  .map(signal => [
    signal.signalDate,
    signal.assetId,
    signal.action,
    signal.consensusScore,
    signal.structuralDowntrend,
    signal.buyTheDipCandidate,
    signal.timingState,
    signal.timingSetup,
    signal.timingScore == null ? null : Number(signal.timingScore.toFixed(10)),
    signal.suggestedInitialFraction,
    Number(signal.targetWeight.toFixed(10))
  ]);
assert.deepEqual(before(shocked), before(base), 'prices changed only after the cutoff must not alter earlier dynamic signals, timing diagnostics or targets');
assert.notEqual(shocked.finalValueEur, base.finalValueEur, 'future prices may change final outcome while prior signals remain invariant');

// Reproduce the real 2022 short-vs-long failure mode at the scanner boundary.
// A dividend-adjusted provider may revise the whole historical prefix when a later
// dividend enters the requested range. The scanner must request split-adjusted
// Close (adjusted:false), making the common prefix invariant to the future end date.
const originalGetHistoricalBars = HistoricalMarketDataService.getHistoricalBars;
const adjustedFlags: Array<boolean | undefined> = [];
(HistoricalMarketDataService as any).getHistoricalBars = async (request: any) => {
  adjustedFlags.push(request.adjusted);
  const startMs = Date.parse(`${request.startDate}T00:00:00Z`);
  const endMs = Date.parse(`${request.endDate}T00:00:00Z`);
  const laterDividendIncluded = request.endDate >= '2023-10-01';
  const dividendBoundaryMs = Date.parse('2023-10-01T00:00:00Z');
  const bars: Array<{ timestamp: string; open: number; high: number; low: number; close: number; volume: number }> = [];
  let i = 0;
  for (let cursorMs = startMs; cursorMs <= endMs; cursorMs += 86_400_000) {
    const rawClose = 100 + i * 0.05 + Math.sin(i / 17) * 0.2;
    const hindsightDividendFactor = laterDividendIncluded && cursorMs < dividendBoundaryMs ? 0.91 : 1;
    const factor = request.adjusted === false ? 1 : hindsightDividendFactor;
    const close = rawClose * factor;
    bars.push({ timestamp: new Date(cursorMs).toISOString(), open: close * 0.999, high: close * 1.002, low: close * 0.998, close, volume: 1000 + i });
    i++;
  }
  return {
    bars,
    provenance: { sourceType: 'REAL', provider: 'prefix-test', symbol: request.symbol, isReproducible: true, datasetFingerprint: `prefix-${request.endDate}-${String(request.adjusted)}` },
    metadata: { providerId: 'prefix-test', providerName: 'Prefix Test', symbol: request.symbol, requestedStartDate: request.startDate, requestedEndDate: request.endDate, timeframe: '1d', adjusted: request.adjusted !== false, adjustmentStatus: request.adjusted === false ? 'UNADJUSTED' : 'ADJUSTED_DERIVED', fetchedAt: '2026-08-31T00:00:00.000Z', cached: false, currency: 'EUR' }
  };
};
try {
  const prefixUniverse: AssetUniverseItem[] = [
    { assetId: 'PREFIX', ticker: 'PREFIX.DE', name: 'Prefix Invariance Asset', category: 'GLOBAL_EQUITY', currency: 'EUR', instrumentType: 'ETF_ETC' }
  ];
  const prefixStart = '2022-01-01';
  const shortEnd = '2023-08-31';
  const longEnd = '2024-02-29';
  const shortScan = await AssetUniverseScanner.scan(prefixUniverse, prefixStart, shortEnd, { minimumBars: 200, maxDataAgeDays: 2, maxSelected: 1 });
  const longScan = await AssetUniverseScanner.scan(prefixUniverse, prefixStart, longEnd, { minimumBars: 200, maxDataAgeDays: 2, maxSelected: 1 });
  const shortBars = shortScan.acceptedDataset.assets[0].bars;
  const longPrefix = longScan.acceptedDataset.assets[0].bars.filter(bar => bar.timestamp.slice(0, 10) <= shortEnd);
  assert.ok(adjustedFlags.length >= 2 && adjustedFlags.every(flag => flag === false), 'universe scanner must request split-adjusted Close without retrospective dividend adjustment');
  assert.deepEqual(
    longPrefix.map(bar => [bar.timestamp, bar.open, bar.high, bar.low, bar.close]),
    shortBars.map(bar => [bar.timestamp, bar.open, bar.high, bar.low, bar.close]),
    'extending the requested end date must not rewrite the shared market-data prefix'
  );
} finally {
  (HistoricalMarketDataService as any).getHistoricalBars = originalGetHistoricalBars;
}


// The reach audit reuses this SAME replay. It must never alter cash, orders or dates.
{
  const shortDataset = dataset(false, 560);
  const reachCatalog: AssetUniverseItem[] = [...catalog];
  // Six same-category candidates deliberately exceed normal starter slots.
  // This confirms an AVOID exists and captures the Top-N vs opportunity-stage distinction.
  const reference = shortDataset.assets[0];
  for (let i = 2; i <= 6; i++) {
    const assetId = `RISK${i}`, ticker = `RISK${i}.DE`;
    reachCatalog.push({ ...catalog[0], assetId, ticker, name: assetId });
    shortDataset.assets.push({ ...reference, assetId, ticker, name: assetId });
  }
  const dates = shortDataset.assets[0].bars.map(row => row.timestamp.slice(0, 10));
  const options = {
    dataset: shortDataset, catalog: reachCatalog, startDate: dates[400],
    explicitDecisionDates: [dates[400], dates[450], dates[500]],
    frequency: 'DAILY' as const, initialCapitalEur: 10_000,
    riskProfile: 'MEDIUM' as const, horizonYears: 3 as const,
    cashBenchmarkAnnualPct: 2.5, minimumBars: 252
  };
  const normal = DynamicHistoricalReplayEngine.run(options);
  const traced = DynamicHistoricalReplayEngine.run({ ...options, researchDecisionReachTrace: true });
  const stripped = traced.signals.map(({ researchDecisionReach, ...rest }) => rest);
  assert.deepEqual(stripped, normal.signals, 'opt-in diagnostic does not change baseline signals or executed amounts');
  assert.deepEqual(traced.events, normal.events, 'opt-in diagnostic does not change executed transactions');
  assert.deepEqual(traced.equityPath, normal.equityPath, 'opt-in diagnostic does not change portfolio valuation');
  assert.equal(traced.finalValueEur, normal.finalValueEur, 'opt-in diagnostic does not change terminal wealth');
  assert.ok(normal.signals.every(signal => signal.researchDecisionReach === undefined), 'default replay never emits the optional diagnostic');
  assert.ok(traced.signals.some(signal => signal.action === 'AVOID'), 'short test must actually exercise the non-funded diagnostic path');
  assert.ok(traced.signals.filter(signal => signal.action === 'AVOID').every(signal =>
    signal.researchDecisionReach != null
    && ['ELIGIBLE', 'REJECTED', 'UNKNOWN'].includes(signal.researchDecisionReach.gateStatus)
    && typeof signal.researchDecisionReach.selectedInGateTopN === 'boolean'
    && typeof signal.researchDecisionReach.presentInOpportunityPool === 'boolean'
    && typeof signal.researchDecisionReach.allocatorNonFundingReason === 'string'
  ), 'AVOID rows carry actual gate and allocator-stage evidence when opted in');
  assert.throws(() => DynamicHistoricalReplayEngine.run({
    ...options, simulationMode: 'HOLD_ONLY', researchDecisionReachTrace: true
  }), /REPLAY_REACH_TRACE_REQUIRES_CUSTODIA_ENGINE/, 'reach tracing must not pretend HOLD_ONLY makes investment decisions');
}

console.log('Dynamic Historical Replay: causal boundary, timing audit, staged deployment horizons, market-data prefix invariance, costs/tax accounting and future isolation passed.');


{
  const explicitDataset = dataset(false, 560);
  const dates = explicitDataset.assets[0].bars.map(bar => bar.timestamp.slice(0,10));
  const explicit = [dates[400], dates[450], dates[500]].filter(Boolean);
  const result = DynamicHistoricalReplayEngine.run({
    dataset: explicitDataset,
    catalog,
    startDate: explicit[0],
    explicitDecisionDates: explicit,
    frequency: 'DAILY',
    initialCapitalEur: 10_000,
    riskProfile: 'MEDIUM',
    horizonYears: 3,
    cashBenchmarkAnnualPct: 2.5,
    minimumBars: 252
  });
  const decisionDates = [...new Set(result.signals.filter(signal => !signal.isInitialAllocation).map(signal => signal.signalDate))];
  assert.equal(result.decisions, explicit.length, 'explicit decision dates must drive exactly the requested canonical decision count when all dates have enough history');
  assert.ok(decisionDates.every(date => explicit.includes(date)), 'explicit decision dates prevent off-calendar signals');
  console.log('✓ explicit decision dates are research-only and constrain the canonical replay calendar');
}


{
  const directDataset = dataset(false, 620);
  const dates = directDataset.assets[0].bars.map(bar => bar.timestamp.slice(0,10));
  const explicit = [dates[400], dates[450], dates[500], dates[550]].filter(Boolean);
  const result = DynamicHistoricalReplayEngine.run({
    dataset: directDataset,
    catalog,
    startDate: explicit[0],
    explicitDecisionDates: explicit,
    frequency: 'DAILY',
    initialCapitalEur: 10_000,
    riskProfile: 'MEDIUM',
    horizonYears: 3,
    cashBenchmarkAnnualPct: 2.5,
    minimumBars: 252,
    researchDirectSelector: {
      policy: 'TIMESFM_DIRECT_SELECTOR_V1',
      selectionsByDate: {
        [explicit[0]]: 'RISK',
        [explicit[1]]: 'DEF',
        [explicit[2]]: 'RISK',
        [explicit[3]]: 'DEF'
      }
    }
  });
  const executedDirect = result.signals.filter(signal => signal.executed && !signal.isInitialAllocation && ['BUY','ADD','EXIT'].includes(signal.action));
  assert.ok(executedDirect.some(signal => signal.assetId === 'RISK' && signal.action === 'BUY'), 'direct selector must buy the chosen asset');
  assert.ok(executedDirect.some(signal => signal.assetId === 'RISK' && signal.action === 'EXIT'), 'direct selector must exit the prior winner when the winner changes');
  assert.ok(executedDirect.some(signal => signal.assetId === 'DEF' && (signal.action === 'BUY' || signal.action === 'ADD')), 'direct selector must rotate into the new winner');
  assert.ok(executedDirect.every(signal => signal.executionDate != null && signal.executionDate > signal.signalDate), 'direct selector must retain NEXT_OPEN causality');
  assert.ok(result.notes.some(note => note.includes('TIMESFM_DIRECT_SELECTOR_V1')), 'direct-selector replay must disclose its research-only mode');
  console.log('✓ direct TimesFM selector controls asset choice while canonical replay retains execution/cost/tax semantics');
}

// Economic regression on deterministic synthetic test bars, not market evidence.
// Compare the former explicit composition with the actual canonical replay adapter.
{
  const options = {
    dataset: dataset(false), catalog, startDate,
    frequency: 'MONTHLY' as const, initialCapitalEur: 10_000,
    riskProfile: 'MEDIUM' as const, horizonYears: 3 as const,
    cashBenchmarkAnnualPct: 2.5, minimumBars: 252
  };
  const former = DynamicHistoricalReplayEngine.run(structuredClone(options), input =>
    applyCoreArchitectureV1(input, applyCoreGateV1(input, PortfolioDecisionEngine.evaluate(input))));
  const current = runDynamicReplayWithRotationExperiment(structuredClone(options), 'CORE_ARCHITECTURE_V1');
  const economicSignals = (result: typeof former) => result.signals.map(signal => {
    const { auditExtensions: _audit, ...economic } = signal as typeof signal & { auditExtensions?: unknown };
    return economic;
  });
  assert.equal(current.decisions, former.decisions);
  assert.ok(current.decisions > 10, 'parity must exercise repeated decisions');
  assert.ok(current.signals.some(signal => signal.executed && !signal.isInitialAllocation), 'parity must exercise actual execution');
  assert.deepEqual(economicSignals(current), economicSignals(former));
  assert.deepEqual(current.events, former.events);
  assert.deepEqual(current.equityPath, former.equityPath);
  assert.equal(current.finalValueEur, former.finalValueEur);
  assert.equal(current.totalFeesEur, former.totalFeesEur);
  assert.equal(current.allCashFinalEur, former.allCashFinalEur);
  assert.equal(current.staticBuyHoldFinalEur, former.staticBuyHoldFinalEur);
  console.log('✓ canonical replay economic regression: signals, fills, equity, fees and benchmarks identical');
}
