import assert from 'node:assert/strict';
import { auditHistoricalReplayEvidence } from '../scripts/auditHistoricalReplayEvidence.mjs';

function fixture() {
  return {
    metadata: { format: 'TRADING_HISTORICAL_REPLAY_AUDIT', exportedAt: '2026-11-24T00:00:00Z' },
    session: {
      initialCapitalEur: 100,
      path: [
        { date: '2020-01-01', equityEur: 100, cashEur: 100, investedEur: 0, assetValuesEur: {}, cashBenchmarkEur: 100 },
        { date: '2020-01-02', equityEur: 102, cashEur: 89, investedEur: 13, assetValuesEur: {A: 13}, cashBenchmarkEur: 100.01 },
        { date: '2020-01-03', equityEur: 104, cashEur: 89, investedEur: 15, assetValuesEur: {A: 15}, cashBenchmarkEur: 100.02 }
      ],
      signals: [{id:'s1',signalDate:'2020-01-01',executionDate:'2020-01-02',assetId:'A',action:'BUY',executed:true,
        notionalEur:10,unitsDelta:1,feeEur:1,estimatedTaxEur:0}],
      executions: [{id:'s1',signalDate:'2020-01-01',executionDate:'2020-01-02',assetId:'A',action:'BUY',
        notionalEur:10,unitsDelta:1,feeEur:1,estimatedTaxEur:0,executionPriceEur:10}],
      checkpoints: [{ finalValueEur: 104 }],
      summary: {
        engineFinalEur:104, engineReturnPct:4,engineMaxDrawdownPct:0,engineFeesEur:1,engineTaxEur:0,
        exactHoldFinalEur:100.02,
        structuralCoreBenchmark:{available:true,finalEur:110,returnPct:10,excessFinalEur:-6,excessReturnPctPoints:-6}
      }
    }
  };
}
let count=0;
function check(label, fn) { fn(); count++; console.log('✓ '+label); }
function rejected(change, expected) {
  const base=fixture(); change(base);
  assert.throws(() => auditHistoricalReplayEvidence(base), e =>
    e instanceof Error && e.message === 'HISTORICAL_EVIDENCE_INTEGRITY_FAIL:'+expected);
}

check('archived replay shape audits independently without importing production strategy', () => {
  const result=auditHistoricalReplayEvidence(fixture());
  assert.equal(result.technical.accounting,'PASS');
  assert.equal(result.technical.signalExecutionParity,'PASS');
  assert.equal(result.technical.nextPortfolioSessionExecutionCount,1);
  assert.equal(result.economic.engineMinusCoreEur,-6);
  assert.equal(result.economic.beatsCore,false);
  assert.equal(result.evidenceLimits.productionPromotionAllowed,false);
  assert.equal(result.evidenceLimits.nextOpenExecutionPriceCannotBeIndependentlyChecked,true);
});
check('negative cash fails',()=>rejected(x=>{x.session.path[1].cashEur=-1},'NEGATIVE_CASH'));
check('equity identities must reconcile',()=>rejected(x=>{x.session.path[1].equityEur+=5},'EQUITY_CASH_ASSETS_MISMATCH'));
check('invested portfolio must equal actual asset values',()=>rejected(x=>{x.session.path[2].assetValuesEur.A=14},'INVESTED_ASSET_SUM_MISMATCH'));
check('same-day execution fails',()=>rejected(x=>{x.session.executions[0].signalDate='2020-01-02'},'SAME_DAY_OR_LOOKAHEAD_EXECUTION'));
check('unmatched fabricated execution fails',()=>rejected(x=>{x.session.executions[0].assetId='FAKE'},'EXECUTION_WITHOUT_EXACT_SIGNAL'));
check('duplicate executed transaction fails',()=>rejected(x=>{x.session.executions.push({...x.session.executions[0]})},'DUPLICATE_EXECUTION_ID'));
check('future lookahead in historical path date fails',()=>rejected(x=>{x.session.path[1].date='2020-01-04'},'PATH_DATES_NOT_STRICTLY_ASCENDING'));
check('fabricated fees fail',()=>rejected(x=>{x.session.summary.engineFeesEur=99},'FEES_MISMATCH'));
check('reported drawdown must equal independent path recomputation',()=>rejected(x=>{x.session.summary.engineMaxDrawdownPct=9},'DRAWDOWN_MISMATCH'));
check('reported core advantage must be arithmetically correct',()=>rejected(x=>{x.session.summary.structuralCoreBenchmark.excessFinalEur=8},'CORE_BENCHMARK_EXCESS_EUR_MISMATCH'));
check('additional paid-in capital does not silently count as investment return',()=>{
  const x=fixture(); x.session.externalCashFlows=[{date:'2020-01-02',kind:'CONTRIBUTION',amountEur:20}];
  const result=auditHistoricalReplayEvidence(x);
  assert.equal(result.evidenceLimits.externalFlows,'RETURN_N_D_UNTIL_FLOW_ADJUSTED_AUDIT');
  assert.equal(result.economic.calendarYears[0].returnPct,null);
  assert.equal(result.economic.engineReturnPct,null);
  assert.equal(result.economic.beatsCore,null);
  assert.equal(result.verdict,'LEDGER_CONSISTENT_FLOW_ADJUSTED_RETURNS_NOT_AUDITED');
});
check('initial buy-and-hold and all-cash comparator have distinct terminal values',()=>{
  const x=fixture();x.session.summary.exactHoldFinalEur=105;x.session.summary.exactHoldProfitEur=5;x.session.summary.exactHoldReturnPct=5;x.session.summary.advantageEur=-1;x.session.summary.advantagePctPoints=-1;
  x.session.checkpoints[0].cashBenchmarkEur=100.02;
  const r=auditHistoricalReplayEvidence(x);
  assert.equal(r.technical.cashBenchmarkArithmetic,'PASS_RECORDED_PATH_ONLY');
  assert.equal(r.technical.initialHoldArithmetic,'PASS_REPORTED_TOTALS_ONLY');
});
check('cash benchmark still fails when its own final checkpoint is inconsistent',()=>rejected(x=>{x.session.checkpoints[0].cashBenchmarkEur=105},'CASH_BENCHMARK_FINAL_MISMATCH'));
check('earlier cash checkpoint must match the corresponding path date',()=>rejected(x=>{x.session.checkpoints.unshift({endDate:'2020-01-02',finalValueEur:102,cashBenchmarkEur:105})},'CASH_BENCHMARK_CHECKPOINT_MISMATCH'));
check('reported initial hold return is audited against its own capital',()=>rejected(x=>{x.session.summary.exactHoldReturnPct=9},'INITIAL_HOLD_RETURN_MISMATCH'));
check('reported initial hold profit has independent identity',()=>rejected(x=>{x.session.summary.exactHoldProfitEur=9},'INITIAL_HOLD_PROFIT_MISMATCH'));
check('reported motor vs hold euro difference must reconcile',()=>rejected(x=>{x.session.summary.advantageEur=9},'INITIAL_HOLD_ADVANTAGE_MISMATCH'));
check('reported motor vs hold pp difference must reconcile',()=>rejected(x=>{x.session.summary.advantagePctPoints=9},'INITIAL_HOLD_ADVANTAGE_PP_MISMATCH'));
function zero(){const x=fixture();x.session.initialPortfolioSource='ZERO';x.session.summary.exactHoldFinalEur=105;x.session.positions=[{assetId:'A',finalNetProfitEur:4}];return x;}
check('zero-start ledger reconciles actual fills, terminal mark and non-trade cash',()=>{
  const x=zero();const r=auditHistoricalReplayEvidence(x).accountingBridge;
  assert.equal(r.status,'RECORDED_LEDGER_RECONCILED');assert.equal(r.positionParity,'PASS_RECORDED_NET_BY_ASSET');
  assert.equal(r.rows[0].grossEur,5);assert.equal(r.rows[0].netEur,4);assert.equal(r.rows[0].buyLots[0].netMarkedProfitEur,4);
  assert.equal(r.cashOutsideTradesEur,0);assert.equal(r.accountingResidualEur,0);
  assert.equal(r.benchmarkBridge.holdMinusGlobalEur,-5);assert.equal(r.benchmarkBridge.engineMinusHoldEur,-1);
  assert.equal(r.benchmarkBridge.engineMinusGlobalEur,-6);assert.equal(r.limits.soldAssetsTerminalPricesNotContained,true);
});
check('non-trade cash remainder is not assigned to a specific rate or position',()=>{
  const x=zero();x.session.path[2].cashEur=90;x.session.path[2].equityEur=105;
  x.session.checkpoints[0].finalValueEur=105;x.session.summary.engineFinalEur=105;x.session.summary.engineReturnPct=5;
  x.session.summary.structuralCoreBenchmark.excessFinalEur=-5;x.session.summary.structuralCoreBenchmark.excessReturnPctPoints=-5;
  const b=auditHistoricalReplayEvidence(x).accountingBridge;
  assert.equal(b.cashOutsideTradesEur,1);assert.equal(b.daysWithNonTradeCash,1);assert.equal(b.accountingResidualEur,0);
  assert.equal(b.limits.cashResidualNotIndependentlyRateVerified,true);
});
check('zero-start bridge rejects mismatched position summaries',()=>{
  const x=zero();x.session.positions[0].finalNetProfitEur=5;assert.throws(()=>auditHistoricalReplayEvidence(x),/BRIDGE_POSITION_NET_MISMATCH/);
});
check('zero-start bridge rejects mismatched execution price and notional',()=>{
  const x=zero();x.session.executions[0].executionPriceEur=12;assert.throws(()=>auditHistoricalReplayEvidence(x),/BRIDGE_PRICE_NOTIONAL_MISMATCH/);
});
check('zero-start bridge rejects invalid execution direction',()=>{
  const x=zero();x.session.executions[0].action='EXIT';x.session.signals[0].action='EXIT';assert.throws(()=>auditHistoricalReplayEvidence(x),/BRIDGE_TRADE_DIRECTION/);
});
check('manual or unspecified opening portfolio has no invented cost basis',()=>assert.equal(auditHistoricalReplayEvidence(fixture()).accountingBridge.status,'N_D'));
check('external flow bridge unavailable even for explicit zero start',()=>{
  const x=zero();x.session.externalCashFlows=[{date:'2020-01-02',amountEur:20}];
  assert.equal(auditHistoricalReplayEvidence(x).accountingBridge.reason,'EXTERNAL_FLOWS_REQUIRE_SEPARATE_ACCOUNTING');
});
check('missing terminal mark produces N/D rather than zero valuation',()=>{
  const x=zero();x.session.path[2].assetValuesEur={};x.session.path[2].investedEur=0;
  x.session.path[2].equityEur=89;x.session.checkpoints[0].finalValueEur=89;
  x.session.summary.engineFinalEur=89;x.session.summary.engineReturnPct=-11;x.session.summary.engineMaxDrawdownPct=(102-89)/102*100;
  x.session.summary.structuralCoreBenchmark.excessFinalEur=-21;x.session.summary.structuralCoreBenchmark.excessReturnPctPoints=-21;
  assert.equal(auditHistoricalReplayEvidence(x).accountingBridge.reason,'OPEN_ASSET_FINAL_MARK_MISSING');
});
console.log('Historical replay evidence independent unit: '+count+'/'+count+' PASS (no market data or replay).');
