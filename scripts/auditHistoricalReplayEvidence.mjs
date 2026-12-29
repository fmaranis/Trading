/**
 * Independent, read-only validation of an exported historical Custodia replay.
 * No network, broker, market data, policy/threshold optimization, or new replay.
 * This verifies recorded ledger consistency, NOT availability of past quotes
 * or profitability on an unopened holdout.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const finite = value => typeof value === 'number' && Number.isFinite(value);
const close = (a, b, tolerance = 0.02) => finite(a) && finite(b) && Math.abs(a - b) <= tolerance;
function requireEvidence(holds, code) {
  if (!holds) throw new Error('HISTORICAL_EVIDENCE_INTEGRITY_FAIL:' + code);
}
function dateOk(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(date + 'T00:00:00Z'));
}
function maxDrawdownPct(path) {
  let peak = 0, maxDrawdown = 0;
  for (const point of path) {
    peak = Math.max(peak, point.equityEur);
    maxDrawdown = Math.max(maxDrawdown, peak > 0 ? (peak - point.equityEur) / peak * 100 : 0);
  }
  return maxDrawdown;
}

/** Recorded ledger bridge only. Complete from-zero simulations with no
 * external flows; never infer unseen sold-asset closes or raw cash rates.
 * Values are unrounded; this is accounting, not causal performance attribution. */
function buildRecordedBridge(s, externalFlowsRecorded) {
  const N_D = reason=>({status:'N_D',reason,productionPromotionAllowed:false});
  if(externalFlowsRecorded) return N_D('EXTERNAL_FLOWS_REQUIRE_SEPARATE_ACCOUNTING');
  // Do not infer the basis of seeded/manual positions from purchase flows.
  if(s.initialPortfolioSource!=='ZERO')return N_D('INITIAL_PORTFOLIO_NOT_EXPLICITLY_ZERO');
  const first=s.path[0],last=s.path.at(-1),summary=s.summary,capital=s.initialCapitalEur;
  if(!close(first.cashEur,capital)||!close(first.investedEur,0)||Object.values(first.assetValuesEur).some(x=>Math.abs(x)>0.02))
    return N_D('INITIAL_CASH_OR_OPENING_MARKS_INCOMPLETE');
  const assets=new Map(),flows=new Map();
  for(const t of s.executions){
    requireEvidence(t.unitsDelta!==0 && ['BUY','ADD','REDUCE','EXIT'].includes(t.action) &&
      (t.unitsDelta>0)===(t.action==='BUY'||t.action==='ADD'), 'BRIDGE_TRADE_DIRECTION');
    requireEvidence(close(Math.abs(t.unitsDelta)*t.executionPriceEur,t.notionalEur),'BRIDGE_PRICE_NOTIONAL_MISMATCH');
    const a=assets.get(t.assetId)??{assetId:t.assetId,ticker:t.ticker,buyEur:0,sellEur:0,feeEur:0,taxEur:0,endUnits:0,operations:[]};
    a.endUnits+=t.unitsDelta;requireEvidence(a.endUnits>=-1e-8,'BRIDGE_NEGATIVE_UNITS');
    if(t.unitsDelta>0)a.buyEur+=t.notionalEur;else a.sellEur+=t.notionalEur;
    a.feeEur+=t.feeEur;a.taxEur+=t.estimatedTaxEur;a.operations.push(t);assets.set(t.assetId,a);
    flows.set(t.executionDate,(flows.get(t.executionDate)??0)+(t.unitsDelta>0?-t.notionalEur:t.notionalEur)-t.feeEur-t.estimatedTaxEur);
  }
  if(Object.keys(last.assetValuesEur).some(k=>!assets.has(k)&&Math.abs(last.assetValuesEur[k])>0.02))
    return N_D('FINAL_ASSET_WITHOUT_EXECUTION_LEDGER');
  const firstSignal=s.executions.filter(t=>t.unitsDelta>0).map(t=>t.signalDate).sort()[0]??null;
  const rows=[...assets.values()].map(({operations,...a})=>{
    const endValueEur=last.assetValuesEur[a.assetId]??0;
    requireEvidence(finite(endValueEur)&&endValueEur>=-0.01,'BRIDGE_FINAL_MARK');
    if(a.endUnits<=1e-8)requireEvidence(close(endValueEur,0),'BRIDGE_CLOSED_POSITION_VALUE');
    else if(!Object.hasOwn(last.assetValuesEur,a.assetId)||endValueEur<=0)return null;
    const grossEur=endValueEur+a.sellEur-a.buyEur;
    // For positions never sold, mark each buy by the implied terminal
    // price. This is a contribution to actual P&L, not a hold counterfactual.
    const buyLots=a.sellEur===0&&a.endUnits>1e-8?operations.map(t=>{
      const impliedTerminalPriceEur=endValueEur/a.endUnits;
      return {executionDate:t.executionDate,signalDate:t.signalDate,initialCohort:t.signalDate===firstSignal,notionalEur:t.notionalEur,
        terminalMarkedValueEur:t.unitsDelta*impliedTerminalPriceEur,
        netMarkedProfitEur:t.unitsDelta*impliedTerminalPriceEur-t.notionalEur-t.feeEur-t.estimatedTaxEur};
    }):null;
    return {...a,endValueEur,grossEur,netEur:grossEur-a.feeEur-a.taxEur,buyLots};
  });
  if(rows.some(r=>r===null))return N_D('OPEN_ASSET_FINAL_MARK_MISSING');
  // Reconcile independent recorded position summaries by asset, where complete.
  let positionParity='N_D';
  if(Array.isArray(s.positions)&&s.positions.length>0){
    const net=new Map();
    for(const p of s.positions){
      requireEvidence(assets.has(p.assetId)&&finite(p.finalNetProfitEur),'BRIDGE_POSITION_SUMMARY_MISSING_OR_UNKNOWN');
      net.set(p.assetId,(net.get(p.assetId)??0)+p.finalNetProfitEur);
    }
    if(rows.every(a=>net.has(a.assetId))){
      for(const a of rows)requireEvidence(close(net.get(a.assetId),a.netEur),'BRIDGE_POSITION_NET_MISMATCH');
      positionParity='PASS_RECORDED_NET_BY_ASSET';
    }
  }
  const sum=k=>rows.reduce((v,r)=>v+r[k],0);
  const grossEur=sum('grossEur'),feesEur=sum('feeEur'),taxEur=sum('taxEur'),netEur=sum('netEur');
  const expectedCashBeforeNonTradeEur=capital+sum('sellEur')-sum('buyEur')-feesEur-taxEur;
  const cashOutsideTradesEur=last.cashEur-expectedCashBeforeNonTradeEur;
  let previous=capital,dailyResidual=0,daysWithNonTradeCash=0;
  for(const p of s.path){const residual=p.cashEur-previous-(flows.get(p.date)??0);dailyResidual+=residual;if(Math.abs(residual)>1e-8)daysWithNonTradeCash++;previous=p.cashEur;}
  requireEvidence(close(dailyResidual,cashOutsideTradesEur),'BRIDGE_CASH_LEDGER_MISMATCH');
  const pathProfit=last.equityEur-capital,accountingResidual=pathProfit-netEur-cashOutsideTradesEur;
  requireEvidence(close(accountingResidual,0),'BRIDGE_PROFIT_IDENTITY');
  const initial=s.executions.filter(t=>t.unitsDelta>0&&t.signalDate===firstSignal);
  const byInitial=initial.map(t=>({assetId:t.assetId,ticker:t.ticker,notionalEur:t.notionalEur,initialCapitalPct:t.notionalEur/capital*100,feeEur:t.feeEur}));
  const hold=summary.exactHoldFinalEur,core=summary.structuralCoreBenchmark;
  const benchmarkBridge=finite(hold)&&core?.available===true&&finite(core.finalEur)?{
    reportedGlobalEur:core.finalEur,reportedHoldEur:hold,reportedEngineEur:summary.engineFinalEur,
    holdMinusGlobalEur:hold-core.finalEur,engineMinusHoldEur:summary.engineFinalEur-hold,engineMinusGlobalEur:summary.engineFinalEur-core.finalEur,
    interpretation:'REPORTED_COMPARATORS_ARITHMETIC_ONLY_NOT_CAUSAL_ATTRIBUTION'
  }:null;
  return {status:'RECORDED_LEDGER_RECONCILED',initialCohort:{signalDate:firstSignal,buys:byInitial,
    unallocatedCapitalBeforeCashAccrualEur:capital-byInitial.reduce((a,t)=>a+t.notionalEur+t.feeEur,0)},
    rows,positionParity,grossEur,feesEur,taxEur,netEur,cashOutsideTradesEur,daysWithNonTradeCash,
    cashAtEndEur:last.cashEur,pathProfitEur:pathProfit,reportedProfitEur:summary.engineFinalEur-capital,
    pathToSummaryResidualEur:summary.engineFinalEur-last.equityEur,accountingResidualEur:accountingResidual,benchmarkBridge,
    limits:{cashResidualNotIndependentlyRateVerified:true,soldAssetsTerminalPricesNotContained:true,holdAndCoreDailyPathsNotContained:true,productionPromotionAllowed:false}};
}

export function auditHistoricalReplayEvidence(document) {
  requireEvidence(document?.metadata?.format === 'TRADING_HISTORICAL_REPLAY_AUDIT', 'EXPORT_FORMAT');
  const session = document.session;
  requireEvidence(session && typeof session === 'object', 'SESSION_MISSING');
  requireEvidence(Array.isArray(session.path) && session.path.length >= 2, 'PATH_MISSING');
  requireEvidence(Array.isArray(session.executions) && Array.isArray(session.signals), 'DECISION_LEDGER_MISSING');
  requireEvidence(finite(session.initialCapitalEur) && session.initialCapitalEur > 0, 'INVALID_INITIAL_CAPITAL');

  const path = session.path;
  let previousDate = '';
  let largestEquityResidualEur = 0;
  let largestAssetResidualEur = 0;
  let minimumCashEur = Infinity;
  for (const point of path) {
    requireEvidence(dateOk(point.date) && point.date > previousDate, 'PATH_DATES_NOT_STRICTLY_ASCENDING');
    previousDate = point.date;
    for (const field of ['equityEur', 'cashEur', 'investedEur']) {
      requireEvidence(finite(point[field]), 'PATH_NONFINITE_' + field);
    }
    requireEvidence(point.equityEur > 0, 'NONPOSITIVE_EQUITY');
    requireEvidence(point.cashEur >= -0.01, 'NEGATIVE_CASH');
    requireEvidence(point.investedEur >= -0.01, 'NEGATIVE_INVESTED');
    const residual = Math.abs(point.equityEur - point.cashEur - point.investedEur);
    largestEquityResidualEur = Math.max(largestEquityResidualEur, residual);
    requireEvidence(residual <= 0.02, 'EQUITY_CASH_ASSETS_MISMATCH');
    requireEvidence(point.assetValuesEur && typeof point.assetValuesEur === 'object'
      && !Array.isArray(point.assetValuesEur), 'ASSET_VALUES_MISSING');
    const assetValues = Object.values(point.assetValuesEur);
    requireEvidence(assetValues.every(finite), 'ASSET_VALUES_NONFINITE');
    const assetResidual = Math.abs(point.investedEur - assetValues.reduce((a, b) => a + b, 0));
    largestAssetResidualEur = Math.max(largestAssetResidualEur, assetResidual);
    requireEvidence(assetResidual <= 0.02, 'INVESTED_ASSET_SUM_MISMATCH');
    minimumCashEur = Math.min(minimumCashEur, point.cashEur);
  }
  const externalFlowsRecorded = [
    session.externalCashFlows, session.appliedExternalCashFlows, session.summary?.appliedExternalCashFlows
  ].some(rows => Array.isArray(rows) && rows.length > 0);
  if (!externalFlowsRecorded) {
    requireEvidence(close(path[0].equityEur, session.initialCapitalEur), 'INITIAL_WEALTH_MISMATCH');
  }

  const signalsById = new Map();
  let previousSignalDate = '';
  for (const signal of session.signals) {
    requireEvidence(typeof signal.id === 'string' && !signalsById.has(signal.id), 'DUPLICATE_SIGNAL_ID');
    requireEvidence(dateOk(signal.signalDate) && signal.signalDate >= previousSignalDate, 'SIGNALS_OUT_OF_ORDER');
    signalsById.set(signal.id, signal);
    previousSignalDate = signal.signalDate;
  }
  const seenExecutions = new Set();
  let precedingExecutionDate = '';
  for (const trade of session.executions) {
    requireEvidence(typeof trade.id === 'string' && !seenExecutions.has(trade.id), 'DUPLICATE_EXECUTION_ID');
    seenExecutions.add(trade.id);
    requireEvidence(dateOk(trade.signalDate) && dateOk(trade.executionDate), 'EXECUTION_DATE_MISSING');
    requireEvidence(trade.signalDate < trade.executionDate, 'SAME_DAY_OR_LOOKAHEAD_EXECUTION');
    requireEvidence(trade.executionDate >= precedingExecutionDate, 'EXECUTION_DATES_OUT_OF_ORDER');
    requireEvidence(trade.executionDate <= path.at(-1).date && trade.executionDate >= path[0].date,
      'EXECUTION_OUTSIDE_PATH');
    requireEvidence(path.some(point => point.date === trade.executionDate), 'EXECUTION_DATE_NOT_VALUED');
    for (const key of ['unitsDelta','notionalEur','feeEur','estimatedTaxEur','executionPriceEur']) {
      requireEvidence(finite(trade[key]), 'EXECUTION_NONFINITE_' + key);
    }
    requireEvidence(trade.feeEur >= 0 && trade.estimatedTaxEur >= 0 &&
      trade.notionalEur >= 0 && trade.executionPriceEur > 0, 'INVALID_TRADE_VALUE');
    const signal = signalsById.get(trade.id);
    requireEvidence(signal && signal.executed === true && signal.assetId === trade.assetId &&
      signal.action === trade.action && signal.signalDate === trade.signalDate &&
      signal.executionDate === trade.executionDate, 'EXECUTION_WITHOUT_EXACT_SIGNAL');
    requireEvidence(close(signal.notionalEur, trade.notionalEur) &&
      close(signal.feeEur, trade.feeEur) && close(signal.estimatedTaxEur, trade.estimatedTaxEur) &&
      close(signal.unitsDelta, trade.unitsDelta, 1e-6), 'EXECUTION_SIGNAL_AMOUNT_MISMATCH');
    precedingExecutionDate = trade.executionDate;
  }
  requireEvidence(session.signals.filter(s => s.executed === true).length === seenExecutions.size,
    'EXECUTED_SIGNAL_COUNT_MISMATCH');

  const summary = session.summary;
  const final = path.at(-1);
  requireEvidence(summary && close(summary.engineFinalEur, final.equityEur), 'ENGINE_FINAL_MISMATCH');
  // With dated external flows, a simple final/initial return is invalid.
  // Flow-adjusted evidence must be audited separately; never infer CAGR or alpha.
  if (!externalFlowsRecorded) {
    requireEvidence(close(summary.engineReturnPct, (final.equityEur / session.initialCapitalEur - 1) * 100),
      'RETURN_MISMATCH');
  }
  const drawdown = maxDrawdownPct(path);
  requireEvidence(close(summary.engineMaxDrawdownPct, drawdown, 1e-6), 'DRAWDOWN_MISMATCH');
  requireEvidence(close(summary.engineFeesEur,
    session.executions.reduce((sum, t) => sum + t.feeEur, 0)), 'FEES_MISMATCH');
  requireEvidence(close(summary.engineTaxEur,
    session.executions.reduce((sum, t) => sum + t.estimatedTaxEur, 0)), 'TAX_MISMATCH');
  requireEvidence(Array.isArray(session.checkpoints) && session.checkpoints.length > 0,
    'CHECKPOINTS_MISSING');
  requireEvidence(close(session.checkpoints.at(-1).finalValueEur, final.equityEur),
    'FINAL_CHECKPOINT_MISMATCH');
  const core = summary.structuralCoreBenchmark;
  if (core?.available && !externalFlowsRecorded) {
    requireEvidence(finite(core.finalEur) && core.finalEur > 0, 'CORE_BENCHMARK_NOT_FINITE');
    requireEvidence(close(core.returnPct, (core.finalEur / session.initialCapitalEur - 1) * 100),
      'CORE_BENCHMARK_RETURN_MISMATCH');
    requireEvidence(close(core.excessFinalEur, summary.engineFinalEur - core.finalEur),
      'CORE_BENCHMARK_EXCESS_EUR_MISMATCH');
    requireEvidence(close(core.excessReturnPctPoints, summary.engineReturnPct - core.returnPct),
      'CORE_BENCHMARK_EXCESS_PPT_MISMATCH');
  }

  // The all-cash comparator and the initial executed-cohort buy-and-hold
  // comparator are two DIFFERENT portfolios. Audit their identities
  // independently; requiring their terminal values to match is invalid.
  const finalCheckpoint = session.checkpoints.at(-1);
  let cashBenchmarkArithmetic = 'N_D';
  if (finalCheckpoint.cashBenchmarkEur != null) {
    requireEvidence(finite(finalCheckpoint.cashBenchmarkEur) && finalCheckpoint.cashBenchmarkEur > 0 &&
      close(finalCheckpoint.cashBenchmarkEur, final.cashBenchmarkEur), 'CASH_BENCHMARK_FINAL_MISMATCH');
    cashBenchmarkArithmetic = 'PASS_RECORDED_PATH_ONLY';
  }
  for (const checkpoint of session.checkpoints) {
    if (checkpoint.cashBenchmarkEur == null || !checkpoint.endDate) continue;
    const point = path.find(p => p.date === checkpoint.endDate);
    requireEvidence(point && finite(checkpoint.cashBenchmarkEur) && checkpoint.cashBenchmarkEur > 0 &&
      close(checkpoint.cashBenchmarkEur, point.cashBenchmarkEur), 'CASH_BENCHMARK_CHECKPOINT_MISMATCH');
    if(cashBenchmarkArithmetic==='N_D')cashBenchmarkArithmetic='PARTIAL_RECORDED_PATH_ONLY';
  }
  let initialHoldArithmetic = 'N_D';
  const hold = summary.exactHoldFinalEur;
  if (hold != null) {
    requireEvidence(finite(hold) && hold > 0, 'INITIAL_HOLD_NOT_FINITE');
    if (!externalFlowsRecorded) {
      const expectedHold = (hold / session.initialCapitalEur - 1) * 100;
      const fields = [
        ['exactHoldProfitEur', hold-session.initialCapitalEur, 'INITIAL_HOLD_PROFIT_MISMATCH'],
        ['exactHoldReturnPct', expectedHold, 'INITIAL_HOLD_RETURN_MISMATCH'],
        ['advantageEur', summary.engineFinalEur-hold, 'INITIAL_HOLD_ADVANTAGE_MISMATCH'],
        ['advantagePctPoints', summary.engineReturnPct-expectedHold, 'INITIAL_HOLD_ADVANTAGE_PP_MISMATCH'],
      ];
      for (const [k,v,code] of fields) if (summary[k] != null) requireEvidence(close(summary[k],v), code);
      initialHoldArithmetic = fields.every(([k])=>finite(summary[k])) ? 'PASS_REPORTED_TOTALS_ONLY' : 'PARTIAL_REPORTED_TOTALS_ONLY';
    }
  }
  const accountingBridge = buildRecordedBridge(session,externalFlowsRecorded);
  const nextPortfolioSessionExecutionCount = session.executions.filter(trade =>
    path.find(row => row.date > trade.signalDate)?.date === trade.executionDate
  ).length;
  const years = [...new Set(path.map(p => p.date.slice(0, 4)))].map(year => {
    const rows = path.filter(p => p.date.startsWith(year));
    const prior = path.findLast(p => p.date < rows[0].date);
    const opening = prior?.equityEur ?? session.initialCapitalEur;
    return {
      year: Number(year),
      sessions: rows.length,
      finalEur: Number(rows.at(-1).equityEur.toFixed(2)),
      returnPct: !externalFlowsRecorded ? Number(((rows.at(-1).equityEur / opening - 1) * 100).toFixed(3)) : null,
      averageCashPct: Number((rows.reduce((a, p) => a + p.cashEur / p.equityEur, 0) / rows.length * 100).toFixed(2)),
      executedTrades: session.executions.filter(t => t.executionDate.startsWith(year)).length
    };
  });
  const executed = session.executions.length;
  const readyAvoid = session.signals.filter(s =>
    s.action === 'AVOID' && (s.timingState === 'ENTRY_READY' || s.timingState === 'ENTRY_STRONG'));
  const candidateDates = new Set(readyAvoid.map(s => s.signalDate));
  const lowCashDates = [...candidateDates].filter(date => {
    const point = path.find(p => p.date >= date);
    return point && point.cashEur / point.equityEur <= 0.05;
  }).length;

  return {
    format: 'CUSTODIA_INDEPENDENT_HISTORICAL_EVIDENCE_AUDIT_V1',
    sourceExportedAt: document.metadata.exportedAt ?? null,
    sample: { start: path[0].date, end: final.date, initialCapitalEur: session.initialCapitalEur,
      decisions: new Set(session.signals.map(s => s.signalDate)).size,
      pathSessions: path.length, executedTrades: executed },
    technical: { accounting: 'PASS', executionChronology: 'PASS', signalExecutionParity: 'PASS',
      benchmarkArithmetic: core?.available && !externalFlowsRecorded ? 'PASS_REPORTED_TOTALS_ONLY' : 'N_D',
      cashBenchmarkArithmetic, initialHoldArithmetic,
      nextPortfolioSessionExecutionCount,
      maxEquityResidualEur: largestEquityResidualEur,
      maxAssetResidualEur: largestAssetResidualEur,
      minimumCashEur },
    economic: { engineFinalEur: Number(final.equityEur.toFixed(2)),
      engineReturnPct: !externalFlowsRecorded ? Number(((final.equityEur / session.initialCapitalEur - 1) * 100).toFixed(3)) : null,
      engineMaxDrawdownPct: Number(drawdown.toFixed(3)),
      reportedCoreFinalEur: core?.available && !externalFlowsRecorded ? Number(core.finalEur.toFixed(2)) : null,
      reportedCoreReturnPct: core?.available && !externalFlowsRecorded ? Number(core.returnPct.toFixed(3)) : null,
      engineMinusCoreEur: core?.available && !externalFlowsRecorded
        ? Number((summary.engineFinalEur - core.finalEur).toFixed(2)) : null,
      beatsCore: core?.available && !externalFlowsRecorded ? summary.engineFinalEur > core.finalEur : null,
      feesEur: Number(summary.engineFeesEur.toFixed(2)),
      taxEur: Number(summary.engineTaxEur.toFixed(2)),
      readyButUnfundedSignals: readyAvoid.length,
      datesWithReadyButUnfundedSignals: candidateDates.size,
      suchDatesAtOrBelow5PctCash: lowCashDates,
      calendarYears: years
    },
    accountingBridge,
    evidenceLimits: {
      marketBarsAndProviderPointInTimeNotContained: true,
      nextOpenExecutionPriceCannotBeIndependentlyChecked: true,
      benchmarkDailyPathNotContained: true,
      historicalUniverseSurvivorshipNotResolved: true,
      externalFlows: externalFlowsRecorded ? 'RETURN_N_D_UNTIL_FLOW_ADJUSTED_AUDIT' : 'NO_EXTERNAL_FLOWS_RECORDED_IN_EXPORT',
      sampleUsedForResearchAndNotFresh: true,
      productionPromotionAllowed: false
    },
    verdict: externalFlowsRecorded ? 'LEDGER_CONSISTENT_FLOW_ADJUSTED_RETURNS_NOT_AUDITED'
      : !core?.available ? 'LEDGER_CONSISTENT_CORE_BENCHMARK_UNAVAILABLE'
      : summary.engineFinalEur > core.finalEur
        ? 'LEDGER_CONSISTENT_CORE_OUTPERFORMANCE_CONSUMED_SAMPLE'
        : 'LEDGER_CONSISTENT_CORE_UNDERPERFORMANCE'
  };
}

// CLI: audit an existing export, never fetch new data or launch a replay.
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('auditHistoricalReplayEvidence.mjs')) {
  try {
    const file = process.argv[2];
    if (!file) throw new Error('Uso: node scripts/auditHistoricalReplayEvidence.mjs <export.json>');
    const result = auditHistoricalReplayEvidence(JSON.parse(readFileSync(resolve(file), 'utf8')));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(String(error?.message ?? error));
    process.exitCode = 1;
  }
}
