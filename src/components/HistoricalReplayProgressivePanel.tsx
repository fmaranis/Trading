import { buildReplayChunkReceipt, replayChunkReceiptMatches, type ReplayChunkReceipt } from '../investment/decision/replayChunkReceipt';
import { buildStructuralCoreBenchmarkReceipt, type StructuralCoreBenchmarkReceipt } from '../investment/decision/replayStructuralCoreBenchmarkReceipt';
import { ReplayRotationExecutionAuditPanel } from './ReplayRotationExecutionAuditPanel';
import { rotationCounterfactualDisplayReason } from '../investment/decision/replayRotationCounterfactualPresentation';
import { buildReplayRotationExecutionReport, type ReplayRotationExecutionReport } from '../investment/decision/replayRotationExecutionReport';
import { CoreAllocationOrigin } from './CoreAllocationOrigin';
import { ReplayCoreSelectionAuditPanel } from './ReplayCoreSelectionAuditPanel';
import { buildReplayCoreSelectionReport, type ReplayCoreSelectionReport } from '../investment/decision/replayCoreSelectionAudit';
import { createIndependentReplayCashAccumulator } from '../investment/decision/replayExternalCashFlows';
import { replayStorageSnapshot, sameReplayStorage, writeReplayStorage, type ReplayStorageSnapshot, REPLAY_AUDIT_STORAGE_CHANGED } from '../investment/decision/replayAuditStorage';
import { REPLAY_AUDIT_VALUATION_VERSION, REPLAY_AUDIT_VALUATION_LEGACY_NOTICE, hasCurrentReplayAuditValuation, isReadableReplayProjection, REPLAY_READABLE_PROJECTION_NOTICE } from '../investment/decision/replayAuditValuationVersion';
import { replayAuditHasExternalFlows, REPLAY_AUDIT_FLOW_UNSUPPORTED } from '../investment/decision/replayAuditFlowBoundary';
import { REPLAY_FISCAL_METHOD_NOTICE, replayWorkerFailurePresentation } from './replayFiscalPresentation';
import { REPLAY_WAIT_PRICE_VOLUME_VERSION } from '../investment/decision/priceVolumeEvidence';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Loader2, Pause, PlayCircle, RotateCcw, ShieldCheck, Square } from 'lucide-react';
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AssetUniverseScanner,
  CASH_BENCHMARK_UPDATED_EVENT,
  CashBenchmarkService,
  cashBenchmarkModeLabel,
  DEFAULT_REPLAY_CASH_BENCHMARK_MODE,
  EUR_PORTFOLIO_DISCOVERY_UNIVERSE,
  SpanishTaxSettingsService,
  type AssetUniverseScanResult,
  type CashBenchmarkMode,
  type DynamicHistoricalReplayResult,
  type DynamicReplayFrequency,
  type DynamicReplayInitialPortfolio,
  type DynamicReplayInitialPortfolioSource,
  type DynamicReplaySignal,
  type DynamicReplaySimulationMode,
  type InvestmentHorizonYears,
  type InvestorRiskProfile
} from '../investment/decision';
import {
  DEFAULT_REPLAY_SCENARIO,
  ReplayInitialPortfolioControls,
  type ReplayScenarioDraft
} from './ReplayInitialPortfolioControls';

interface Props {
  capitalEur: number;
  riskProfile: InvestorRiskProfile;
  horizonYears: InvestmentHorizonYears;
}

type RunMode = 'MANUAL' | 'AUTO';
type SessionStatus = 'IDLE' | 'LOADING_DATA' | 'READY' | 'RUNNING' | 'DONE';
type WorkerResponse =
  | { type: 'READY'; engineValuationVersion?: string; researchPriceVolumeVersion?: string }
  | { type: 'RESULT'; engineValuationVersion?: string; requestedEndDate: string; runId?: number; result: DynamicHistoricalReplayResult }
  | { type: 'ERROR'; error: string; requestedEndDate?: string; runId?: number }
  | { type: 'RESET_DONE' };

interface AuditExecution {
  id: string;
  signature: string;
  executionDate: string;
  signalDate: string;
  assetId: string;
  ticker: string;
  action: 'BUY' | 'ADD' | 'REDUCE' | 'EXIT';
  unitsDelta: number;
  notionalEur: number;
  feeEur: number;
  realizedGainEur: number;
  estimatedTaxEur: number;
  taxDeferredTransferEur: number;
  executionPriceEur: number | null;
  reason: string;
}

interface AuditSignal {
  id: string;
  signalDate: string;
  executionDate: string | null;
  assetId: string;
  ticker: string;
  action: DynamicReplaySignal['action'];
  recommendedAmountEur: number;
  targetWeight: number;
  currentWeight: number;
  executed: boolean;
  reason: string;
  timingState?: DynamicReplaySignal['timingState'];
}

interface AuditPathPoint {
  date: string;
  equityEur: number;
  cashEur: number;
  investedEur: number;
  cashBenchmarkEur: number;
  regime: string;
  method: string;
  assetValuesEur: Record<string, number>;
}

interface AuditCheckpoint {
  requestedEndDate: string;
  endDate: string;
  finalValueEur: number;
  totalReturnPct: number;
  cashEur: number;
  cashBenchmarkEur: number;
  maxDrawdownPct: number;
  decisions: number;
  cumulativeExecutions: number;
  assetValuesEur: Record<string, number>;
}

interface PositionSummary {
  id: string;
  assetId: string;
  ticker: string;
  name: string;
  entryDate: string;
  exitDate: string | null;
  status: 'CERRADA' | 'ABIERTA';
  entryPriceEur: number | null;
  totalBoughtEur: number;
  totalFeesEur: number;
  realizedGainEur: number; // fiscal difference as reported by the engine (before deferral)
  marketRealizedGainEur?: number; // after execution fees; current audit only
  remainingMarketBasisEur?: number;
  estimatedTaxEur: number;
  taxDeferredTransferEur: number;
  mfePct: number;
  maePct: number;
  finalGrossProfitEur: number;
  finalGrossPct: number;
  finalNetProfitEur: number;
  finalNetPct: number;
  taxLabel: string;
}

interface ReplaySummary {
  structuralCoreBenchmark?: StructuralCoreBenchmarkReceipt;
  coreSelectionReport?: ReplayCoreSelectionReport;
  rotationExecutionReport?: ReplayRotationExecutionReport;
  researchPriceVolumeOutcomes?: DynamicHistoricalReplayResult['researchPriceVolumeOutcomes'];
  endDate: string;
  engineFinalEur: number;
  engineProfitEur: number;
  engineReturnPct: number;
  engineMaxDrawdownPct: number;
  engineFeesEur: number;
  engineTaxEur: number;
  engineTransferredEur: number;
  exactHoldFinalEur: number | null;
  exactHoldProfitEur: number | null;
  exactHoldReturnPct: number | null;
  advantageEur: number | null;
  advantagePctPoints: number | null;
  taxMethod: DynamicHistoricalReplayResult['taxMethod'];
  initialPortfolioDate: string | null;
  exactHoldUnavailableReason?: string;
  accountingStartDate?: string;
  firstCausalDecisionDate?: string;
}

interface AuditConfig {
  engineValuationVersion?: string;
  valuationRiskProfile?: InvestorRiskProfile;
  valuationHorizonYears?: InvestmentHorizonYears;
  valuationTaxSettings?: ReturnType<typeof SpanishTaxSettingsService.load>;
  startDate: string;
  frequency: DynamicReplayFrequency;
  runMode: RunMode;
  durationMonths: number;
  chunkDays: number;
  initialCapitalEur: number;
  cashBenchmarkMode: CashBenchmarkMode;
  cashBenchmarkAnnualPct: number;
  simulationMode: DynamicReplaySimulationMode;
  initialPortfolioSource: DynamicReplayInitialPortfolioSource;
  initialPortfolio?: DynamicReplayInitialPortfolio;
}

interface PersistedAudit extends AuditConfig {
  version: 3 | 4;
  checkpoints: AuditCheckpoint[];
  executions: AuditExecution[];
  path: AuditPathPoint[];
  signals: AuditSignal[];
  summary?: ReplaySummary | null;
  positions?: PositionSummary[];
}

const STORAGE_KEY = 'historical_progressive_audit_v3';
const LEGACY_STORAGE_KEY = 'historical_progressive_audit_v2';
const MATERIAL_ACTIONS = new Set(['BUY', 'ADD', 'REDUCE', 'EXIT']);
const AUTO_PAUSE_MS = 300;
const ASSET_COLORS = ['#22d3ee', '#a78bfa', '#f59e0b', '#34d399', '#fb7185', '#60a5fa', '#f472b6', '#a3e635', '#fb923c', '#2dd4bf', '#c084fc', '#facc15'];

function isoDate(d: Date): string { return d.toISOString().slice(0, 10); }
function today(): string { return isoDate(new Date()); }
function yearsAgo(years: number): string { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - years); return isoDate(d); }
function warmupDate(date: string): string { const d = new Date(`${date}T00:00:00Z`); d.setUTCFullYear(d.getUTCFullYear() - 3); return isoDate(d); }
function addDays(date: string, days: number): string { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return isoDate(d); }
function addMonths(date: string, months: number): string { const d = new Date(`${date}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + months); return isoDate(d); }
function earlierDate(a: string, b: string): string { return a < b ? a : b; }
function buildChunkEnds(startDate: string, finalDate: string, chunkDays: number): string[] {
  const out: string[] = [];
  let cursor = addDays(startDate, chunkDays);
  while (cursor < finalDate) { out.push(cursor); cursor = addDays(cursor, chunkDays); }
  if (!out.length || out.at(-1) !== finalDate) out.push(finalDate);
  return out;
}
function catalogueLabel(assetId: string, ticker: string): string {
  return EUR_PORTFOLIO_DISCOVERY_UNIVERSE.find(asset => asset.assetId === assetId)?.name ?? ticker;
}
function actionLabel(action: DynamicReplaySignal['action']): string {
  if (action === 'BUY') return 'COMPRAR';
  if (action === 'ADD') return 'AÑADIR';
  if (action === 'REDUCE') return 'REDUCIR';
  if (action === 'EXIT') return 'SALIR';
  if (action === 'AVOID') return 'NO COMPRAR';
  return 'MANTENER';
}
function executionSignature(signal: DynamicReplaySignal): string {
  return [signal.id, signal.executionDate ?? '', signal.action, signal.assetId, signal.unitsDelta.toFixed(10), signal.notionalEur.toFixed(6), signal.feeEur.toFixed(6), signal.realizedGainEur.toFixed(6), signal.estimatedTaxEur.toFixed(6), signal.taxDeferredTransferEur.toFixed(6), signal.executionPriceEur == null ? '' : signal.executionPriceEur.toFixed(8)].join('|');
}
function toAuditExecution(signal: DynamicReplaySignal): AuditExecution {
  return {
    id: signal.id,
    signature: executionSignature(signal),
    executionDate: signal.executionDate!,
    signalDate: signal.signalDate,
    assetId: signal.assetId,
    ticker: signal.ticker,
    action: signal.action as AuditExecution['action'],
    unitsDelta: signal.unitsDelta,
    notionalEur: signal.notionalEur,
    feeEur: signal.feeEur,
    realizedGainEur: signal.realizedGainEur,
    estimatedTaxEur: signal.estimatedTaxEur,
    taxDeferredTransferEur: signal.taxDeferredTransferEur,
    executionPriceEur: signal.executionPriceEur,
    reason: signal.reason
  };
}
function toAuditSignal(signal: DynamicReplaySignal): AuditSignal {
  return signal;
}
function loadPersistedAudit(): PersistedAudit | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedAudit;
    if (parsed?.version !== 3 && parsed?.version !== 4) return null;
    if (parsed.version === 3 && Array.isArray(parsed.executions)) {
      parsed.executions=parsed.executions.map(execution=>{const next={...execution};for(const key of ['feeEur','realizedGainEur','estimatedTaxEur','taxDeferredTransferEur'] as const)if(!Number.isFinite(Number(next[key])))next[key]=0;return next;});
    }
    return parsed;
  } catch { return null; }
}
function loadLegacyAudit(): any | null {
  try { const raw = localStorage.getItem(LEGACY_STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function savedCashMode(saved: PersistedAudit | null): CashBenchmarkMode {
  return saved?.cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0' ? 'HISTORICAL_ECB_DFR_FLOOR_0' : 'FIXED_USER_RATE';
}
function savedSimulationMode(saved: PersistedAudit | null): DynamicReplaySimulationMode {
  return saved?.simulationMode === 'HOLD_ONLY' ? 'HOLD_ONLY' : 'CUSTODIA_ENGINE';
}
function savedPortfolioSource(saved: PersistedAudit | null): DynamicReplayInitialPortfolioSource {
  return saved?.initialPortfolioSource === 'MANUAL' || saved?.initialPortfolioSource === 'CURRENT_PORTFOLIO' ? saved.initialPortfolioSource : 'ZERO';
}
function initialPortfolioSignature(portfolio?: DynamicReplayInitialPortfolio): string {
  if (!portfolio) return 'ZERO';
  const allocations = [...portfolio.allocations]
    .map(row => ({ assetId: row.assetId, amountEur: Number(row.amountEur.toFixed(6)) }))
    .sort((a, b) => a.assetId.localeCompare(b.assetId));
  return JSON.stringify({ source: portfolio.source, cashEur: Number(portfolio.cashEur.toFixed(6)), allocations });
}
function sameConfiguration(saved: PersistedAudit | null, config: AuditConfig): boolean {
  if (!saved || !hasCurrentReplayAuditValuation(saved) || !hasCurrentReplayAuditValuation(config)) return false;
  const mode = savedCashMode(saved);
  const sameRate = config.cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0'
    ? true
    : Number.isFinite(Number(saved.cashBenchmarkAnnualPct)) && Math.abs(Number(saved.cashBenchmarkAnnualPct) - config.cashBenchmarkAnnualPct) < 1e-9;
  return Boolean(
    mode === config.cashBenchmarkMode
    && saved.startDate === config.startDate
    && saved.frequency === config.frequency
    && saved.runMode === config.runMode
    && saved.durationMonths === config.durationMonths
    && saved.chunkDays === config.chunkDays
    && Math.abs(saved.initialCapitalEur - config.initialCapitalEur) < 0.01
    && savedSimulationMode(saved) === config.simulationMode
    && savedPortfolioSource(saved) === config.initialPortfolioSource
    && initialPortfolioSignature(saved.initialPortfolio) === initialPortfolioSignature(config.initialPortfolio)
    && saved.valuationRiskProfile === config.valuationRiskProfile
    && saved.valuationHorizonYears === config.valuationHorizonYears
    && saved.valuationTaxSettings?.contextConfirmed === config.valuationTaxSettings?.contextConfirmed
    && saved.valuationTaxSettings?.priorSavingsTaxableBaseEur === config.valuationTaxSettings?.priorSavingsTaxableBaseEur
    && sameRate
  );
}
function latestPrice(scan: AssetUniverseScanResult, assetId: string, date: string): number | null {
  const asset = scan.acceptedDataset.assets.find(item => item.assetId === assetId);
  const bar = asset?.bars.filter(item => item.timestamp.slice(0, 10) <= date).at(-1);
  return bar && bar.close > 0 ? bar.close : null;
}

function buildPath(result: DynamicHistoricalReplayResult, scan: AssetUniverseScanResult, executions: AuditExecution[], requestedStartDate: string): AuditPathPoint[] {
  const trackedAssets = [...new Set(executions.map(item => item.assetId))];
  const prices = new Map<string,{date:string;close:number}[]>();
  const priceIndex = new Map<string,number>(), lastPrice = new Map<string,number>();
  for (const assetId of trackedAssets) {
    const asset=scan.acceptedDataset.assets.find(item=>item.assetId===assetId);
    prices.set(assetId,(asset?.bars??[]).map(bar=>({date:bar.timestamp.slice(0,10),close:bar.close})).sort((a,b)=>a.date.localeCompare(b.date)));
    priceIndex.set(assetId,0);
  }
  const ordered=[...executions].sort((a,b)=>a.executionDate.localeCompare(b.executionDate)||
    (a.id.endsWith('_INITIAL')?0:1)-(b.id.endsWith('_INITIAL')?0:1)||
    a.signalDate.localeCompare(b.signalDate)||Number(a.unitsDelta>0)-Number(b.unitsDelta>0)||a.id.localeCompare(b.id));
  if(new Set(ordered.map(op=>op.id)).size!==ordered.length||ordered.some(op=>!op.id||!op.assetId||!Number.isFinite(op.unitsDelta)||op.unitsDelta===0||op.executionDate>result.endDate))
    throw Error('Operaciones de trayectoria no verificables.');
  let cursor=0;
  const units=new Map<string,number>(),out:AuditPathPoint[]=[];
  if ((!result.initialPortfolioSource || result.initialPortfolioSource === 'ZERO') && (!result.equityPath.length || result.equityPath[0].date > requestedStartDate)) {
    out.push({ date: requestedStartDate, equityEur: result.initialCapitalEur, cashEur: result.initialCapitalEur, investedEur: 0, cashBenchmarkEur: result.initialCapitalEur, regime: 'PRE_DECISION', method: 'N/D', assetValuesEur: {} });
  }
  for(const point of result.equityPath){
    // Use observed quotations up to each date, including the last quote before
    // accounting start and any dates omitted by the requested path. No future.
    for(const assetId of trackedAssets){
      const bars=prices.get(assetId)!, i=priceIndex.get(assetId)!;
      let j=i;
      while(j<bars.length&&bars[j].date<=point.date){
        if(!Number.isFinite(bars[j].close)||bars[j].close<=0)lastPrice.delete(assetId);
        else lastPrice.set(assetId,bars[j].close);
        j++;
      }
      priceIndex.set(assetId,j);
    }
    while(cursor<ordered.length&&ordered[cursor].executionDate<=point.date){
      const op=ordered[cursor++], next=(units.get(op.assetId)??0)+op.unitsDelta;
      if(next< -1e-10)throw Error('Saldo de unidades negativo en '+op.assetId);
      units.set(op.assetId,Math.max(0,next));
    }
    const assetValuesEur:Record<string,number>={};
    for(const assetId of trackedAssets){
      const quantity=units.get(assetId)??0,price=lastPrice.get(assetId);
      if(quantity>1e-12&&(price==null||!Number.isFinite(price)||price<=0))throw Error('Falta valoración real de '+assetId+' a '+point.date);
      assetValuesEur[assetId]=quantity>1e-12?quantity*price!:0;
    }
    const subtotal=Object.values(assetValuesEur).reduce((a,b)=>a+b,0);
    if(!Number.isFinite(point.investedEur)||Math.abs(subtotal-point.investedEur)>Math.max(.00002,Math.abs(point.investedEur)*1e-12))
      throw Error('El desglose por activo no coincide con lo invertido por el motor a '+point.date+'. No se reemplaza el checkpoint.');
    out.push({date:point.date,equityEur:point.equityEur,cashEur:point.cashEur,investedEur:point.investedEur,cashBenchmarkEur:point.cashBenchmarkEur,regime:point.regime,method:point.method,assetValuesEur});
  }
  if(cursor!==ordered.length)throw Error('Quedan operaciones fuera de la trayectoria valorada.');
  return out;
}

function buildExactInitialHold(input: {
  scan: AssetUniverseScanResult;
  executions: AuditExecution[];
  initialCapitalEur: number;
  accountingStartDate: string;
  endDate: string;
  cashSettings?: {mode:CashBenchmarkMode;fixedAnnualPct:number;tax:ReturnType<typeof SpanishTaxSettingsService.load>};
}): { finalEur: number | null; returnPct: number | null; firstDate: string | null; unavailableReason?: string } {
  const positive = input.executions
    .filter(operation => operation.unitsDelta > 0)
    .sort((a, b) => a.signalDate.localeCompare(b.signalDate) || a.executionDate.localeCompare(b.executionDate) || a.id.localeCompare(b.id));
  const firstSignalDate = positive[0]?.signalDate ?? null;
  const unavailable = (reason:string) => ({finalEur:null,returnPct:null,firstDate:firstSignalDate,unavailableReason:reason});
  if (!firstSignalDate) return unavailable('No hay compras iniciales ejecutadas.');
  const settings=input.cashSettings;
  const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  if (!settings || !['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'].includes(settings.mode) ||
    !Number.isFinite(settings.fixedAnnualPct)||settings.fixedAnnualPct<0||settings.fixedAnnualPct>50||
    !Number.isFinite(settings.tax.priorSavingsTaxableBaseEur)||settings.tax.priorSavingsTaxableBaseEur<0||typeof settings.tax.contextConfirmed!=='boolean')return unavailable('No constan los ajustes de efectivo y fiscalidad de esta prueba.');
  if(!Number.isFinite(input.initialCapitalEur)||input.initialCapitalEur<=0||!validDate(input.accountingStartDate)||!validDate(input.endDate)||!validDate(firstSignalDate)||firstSignalDate<input.accountingStartDate||firstSignalDate>input.endDate)return unavailable('Fechas o capital inicial no verificables.');
  const initialBuys = positive.filter(operation => operation.signalDate === firstSignalDate);
  if(new Set(initialBuys.map(o=>o.id)).size!==initialBuys.length||initialBuys.some(o=>!o.id||!o.assetId||!validDate(o.executionDate)||o.executionDate<firstSignalDate||o.executionDate>input.endDate||!Number.isFinite(o.unitsDelta)||!Number.isFinite(o.notionalEur)||o.notionalEur<=0||!Number.isFinite(o.feeEur)||o.feeEur<0))return unavailable('Operaciones iniciales incompletas o inconsistentes.');
  // The comparison has its own cash and yearly interest ledger. Accounting
  // begins at the actual engine start, not the first successful BUY signal.
  // Never apply ratios from the independent all-cash comparator.
  const account=createIndependentReplayCashAccumulator({initialCapitalEur:input.initialCapitalEur,annualPct:settings.fixedAnnualPct,startDate:input.accountingStartDate,cashSettings:settings});
  const executionDates = [...new Set(initialBuys.map(operation => operation.executionDate))].sort();
  for (const executionDate of executionDates) {
    const available=account.advanceTo(executionDate);
    const spentOnDate = initialBuys.filter(operation => operation.executionDate === executionDate).reduce((sum,operation)=>sum+operation.notionalEur+operation.feeEur,0);
    if(!Number.isFinite(spentOnDate)||spentOnDate>available+Math.max(1e-8,available*1e-12))return unavailable('Las compras de la cohorte inicial no se pueden financiar sólo con su efectivo.');
    // Local cash debit only; not an external contribution/withdrawal.
    account.applyExternalFlow(-spentOnDate,executionDate);
  }
  let finalEur=account.projectTo(input.endDate);
  for(const operation of initialBuys){
    const price=latestPrice(input.scan,operation.assetId,input.endDate);
    if(price==null||!Number.isFinite(price)||price<=0)return unavailable('Falta una valoración final de la cohorte inicial.');
    finalEur+=operation.unitsDelta*price;
  }
  if(!Number.isFinite(finalEur))return unavailable('Valor final de la cohorte no verificable.');
  return {finalEur,returnPct:(finalEur/input.initialCapitalEur-1)*100,firstDate:firstSignalDate};
}

function buildPositionSummaries(scan: AssetUniverseScanResult, executions: AuditExecution[], endDate: string): PositionSummary[] {
  if (new Set(executions.map(op=>op.id)).size!==executions.length || executions.some(op=>!op.id||!op.assetId||!/^\d{4}-\d{2}-\d{2}$/.test(op.executionDate)||op.executionDate>endDate||!Number.isFinite(op.unitsDelta)||op.unitsDelta===0))
    throw Error('Operaciones duplicadas o fuera del periodo en el desglose.');
  const grouped = new Map<string, AuditExecution[]>();
  for (const operation of executions) grouped.set(operation.assetId, [...(grouped.get(operation.assetId) ?? []), operation]);
  const summaries: PositionSummary[] = [];

  for (const [assetId, rawOperations] of grouped) {
    const operations = [...rawOperations].sort((a, b) => a.executionDate.localeCompare(b.executionDate) ||
      (a.id.endsWith('_INITIAL') ? 0 : 1) - (b.id.endsWith('_INITIAL') ? 0 : 1) ||
      (a.signalDate ?? a.executionDate).localeCompare(b.signalDate ?? b.executionDate) ||
      Number(a.unitsDelta > 0) - Number(b.unitsDelta > 0) || a.id.localeCompare(b.id));
    const asset = scan.acceptedDataset.assets.find(item => item.assetId === assetId);
    const bars = asset?.bars.map(bar => ({ date: bar.timestamp.slice(0, 10), close: bar.close })).filter(bar => Number.isFinite(bar.close) && bar.close > 0).sort((a,b)=>a.date.localeCompare(b.date)) ?? [];
    let cycleIndex = 0;
    let cycleOps: AuditExecution[] = [];
    let runningUnits = 0;

    const closeCycle = (ops: AuditExecution[], closed: boolean) => {
      if (!ops.length) return;
      cycleIndex += 1;
      const entryDate = ops.find(op => op.unitsDelta > 0)?.executionDate;
      if (!entryDate) return;
      const exitDate = closed ? ops.at(-1)!.executionDate : null;
      const cycleEnd = exitDate ?? endDate;
      const totalBoughtEur = ops.filter(op => op.unitsDelta > 0).reduce((sum, op) => sum + op.notionalEur, 0);
      const totalFeesEur = ops.reduce((sum, op) => sum + op.feeEur, 0);
      const realizedGainEur = ops.reduce((sum, op) => sum + op.realizedGainEur, 0);
      const estimatedTaxEur = ops.reduce((sum, op) => sum + op.estimatedTaxEur, 0);
      const deferredInEur = ops.filter(op => op.unitsDelta > 0).reduce((sum, op) => sum + op.taxDeferredTransferEur, 0);
      const deferredOutEur = ops.filter(op => op.unitsDelta < 0).reduce((sum, op) => sum + op.taxDeferredTransferEur, 0);
      const taxDeferredTransferEur = deferredInEur + deferredOutEur;
      const entryPriceEur = ops.find(op => op.unitsDelta > 0)?.executionPriceEur ?? null;
      // Market cost and fiscal cost can diverge after a tax-deferred transfer.
      // Reconstruct economic FIFO from actual fills; never use the fiscal
      // realized gain to value a market position.
      const lots: { units: number; costEur: number }[] = [];
      let units = 0, contributedEur = 0, marketRealizedGainEur = 0, saleProceedsEur = 0, cursor = 0;
      let maxPct = 0, minPct = 0;
      const apply = (op: AuditExecution) => {
        if (!Number.isFinite(op.unitsDelta) || op.unitsDelta === 0 || !Number.isFinite(op.notionalEur) || op.notionalEur <= 0 ||
            !Number.isFinite(op.feeEur) || op.feeEur < 0 || !Number.isFinite(op.realizedGainEur) ||
            !Number.isFinite(op.estimatedTaxEur) || op.estimatedTaxEur < 0 || !Number.isFinite(op.taxDeferredTransferEur) || op.taxDeferredTransferEur < 0)
          throw Error('Operación no verificable en el desglose de ' + assetId);
        if (op.unitsDelta > 0) {
          const costEur = op.notionalEur + op.feeEur;
          lots.push({ units: op.unitsDelta, costEur });
          units += op.unitsDelta; contributedEur += costEur;
        } else {
          const sold = -op.unitsDelta, tolerance = Math.max(1e-10, units * 1e-12);
          if (sold > units + tolerance || op.feeEur > op.notionalEur) throw Error('Venta sin saldo verificable en ' + assetId);
          let remaining = Math.min(sold, units), basis = 0;
          while (remaining > 1e-12 && lots.length) {
            const lot = lots[0], used = Math.min(lot.units, remaining);
            const cost = lot.costEur * used / lot.units;
            basis += cost; remaining -= used;
            lot.units -= used; lot.costEur -= cost;
            if (lot.units <= 1e-12) lots.shift();
          }
          if (remaining > tolerance) throw Error('Lotes de mercado incompletos en ' + assetId);
          units = Math.max(0, units - sold);
          const proceeds = op.notionalEur - op.feeEur;
          saleProceedsEur += proceeds;
          marketRealizedGainEur += proceeds - basis;
        }
      };
      const basis = () => lots.reduce((sum, lot) => sum + lot.costEur, 0);
      const observe = (price: number | null) => {
        if (units > 1e-10 && (price == null || !Number.isFinite(price) || price <= 0)) throw Error('Falta valoración de mercado de ' + assetId);
        const value = units > 1e-10 ? units * price! : 0;
        const profit = marketRealizedGainEur + value - basis();
        // Independent identity over the same trade cash flows, no fiscal gain.
        const cashProfit = saleProceedsEur + value - contributedEur;
        if (!Number.isFinite(profit) || Math.abs(profit - cashProfit) > Math.max(1e-7, contributedEur * 1e-10))
          throw Error('Descuadre de lotes de mercado en ' + assetId);
        const pct = contributedEur > 0 ? profit / contributedEur * 100 : 0;
        maxPct = Math.max(maxPct, pct); minPct = Math.min(minPct, pct);
        return profit;
      };
      for (const bar of bars.filter(bar => bar.date >= entryDate && bar.date <= cycleEnd)) {
        // Initial allocations can be dated on a non-trading day. Apply every
        // earlier fill before the next actual close, not only exact-date fills.
        while (cursor < ops.length && ops[cursor].executionDate <= bar.date) apply(ops[cursor++]);
        observe(bar.close);
      }
      while (cursor < ops.length) apply(ops[cursor++]);
      const remainingMarketBasisEur = basis();
      const afterFeesBeforeTaxProfitEur = observe(units > 1e-10 ? bars.filter(bar=>bar.date<=cycleEnd).at(-1)?.close ?? null : null);
      const finalGrossProfitEur = afterFeesBeforeTaxProfitEur + totalFeesEur;
      const finalNetProfitEur = afterFeesBeforeTaxProfitEur - estimatedTaxEur;
      const denominator = Math.max(1e-9, totalBoughtEur);
      const taxLabel = deferredOutEur > 0 && estimatedTaxEur > 1e-9
        ? `TRASPASO PARCIAL · ${deferredOutEur.toFixed(2)} € diferidos · parte no diferida con impuesto ${estimatedTaxEur.toFixed(2)} €`
        : deferredOutEur > 0
          ? `TRASPASO DIFERIDO · ${deferredOutEur.toFixed(2)} € · impuesto inmediato 0 €`
          : estimatedTaxEur > 0
            ? `VENTA CON PLUSVALÍA FISCAL · impuesto estimado ${estimatedTaxEur.toFixed(2)} €`
            : realizedGainEur < -1e-9
              ? 'VENTA CON PÉRDIDA FISCAL · impuesto estimado 0 € en esta operación'
              : !closed && deferredInEur > 0
                ? `POSICIÓN ABIERTA · ${deferredInEur.toFixed(2)} € recibidos mediante traspaso fiscalmente diferido`
                : closed
                  ? 'SIN IMPUESTO ESTIMADO EN LA SALIDA'
                  : 'POSICIÓN ABIERTA · fiscalidad no realizada todavía';
      summaries.push({
        id: `${assetId}_${cycleIndex}_${entryDate}`,
        assetId,
        ticker: ops[0].ticker,
        name: catalogueLabel(assetId, ops[0].ticker),
        entryDate,
        exitDate,
        status: closed ? 'CERRADA' : 'ABIERTA',
        entryPriceEur,
        totalBoughtEur,
        totalFeesEur,
        realizedGainEur,
        marketRealizedGainEur,
        remainingMarketBasisEur,
        estimatedTaxEur,
        taxDeferredTransferEur,
        mfePct: Math.max(0, maxPct),
        maePct: Math.min(0, minPct),
        finalGrossProfitEur,
        finalGrossPct: finalGrossProfitEur / denominator * 100,
        finalNetProfitEur,
        finalNetPct: finalNetProfitEur / denominator * 100,
        taxLabel
      });
    };

    for (const operation of operations) {
      const before = runningUnits;
      if (before <= 1e-10 && operation.unitsDelta < 0) throw Error('Venta sin posición de mercado en ' + assetId);
      if (before <= 1e-10 && operation.unitsDelta > 0) cycleOps = [];
      cycleOps.push(operation);
      runningUnits = Math.max(0, runningUnits + operation.unitsDelta);
      if (before > 0 && runningUnits <= 1e-10) { closeCycle(cycleOps, true); cycleOps = []; }
    }
    if (cycleOps.length && runningUnits > 1e-10) closeCycle(cycleOps, false);
  }
  return summaries.sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.ticker.localeCompare(b.ticker));
}

export const HistoricalReplayProgressivePanel: React.FC<Props> = ({ capitalEur, riskProfile, horizonYears }) => {
  const [startDate, setStartDate] = useState(() => yearsAgo(2));
  const [frequency, setFrequency] = useState<DynamicReplayFrequency>('MONTHLY');
  const [runMode, setRunMode] = useState<RunMode>('MANUAL');
  const [durationMonths, setDurationMonths] = useState(12);
  const [chunkDays, setChunkDays] = useState(30);
  const [initialCapital, setInitialCapital] = useState(() => Math.max(1, capitalEur).toFixed(2));
  const [scenario, setScenario] = useState<ReplayScenarioDraft>(DEFAULT_REPLAY_SCENARIO);
  const [portfolioValuationPending, setPortfolioValuationPending] = useState(false);
  const portfolioValuationPendingRef = useRef(false);
  const onPortfolioValuationPending = React.useCallback((pending:boolean)=>{
    portfolioValuationPendingRef.current=pending; setPortfolioValuationPending(pending);
  },[]);

  const [cashBenchmarkMode, setCashBenchmarkMode] = useState<CashBenchmarkMode>(DEFAULT_REPLAY_CASH_BENCHMARK_MODE);
  const [cashBenchmarkAnnualPct, setCashBenchmarkAnnualPct] = useState(() => CashBenchmarkService.load());
  const [status, setStatus] = useState<SessionStatus>('IDLE');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [coverage, setCoverage] = useState<{ accepted: number; scanned: number; from: string } | null>(null);
  const [chunkEnds, setChunkEnds] = useState<string[]>([]);
  const [checkpoints, setCheckpoints] = useState<AuditCheckpoint[]>([]);
  const [executions, setExecutions] = useState<AuditExecution[]>([]);
  const [path, setPath] = useState<AuditPathPoint[]>([]);
  const [signals, setSignals] = useState<AuditSignal[]>([]);
  const [summary, setSummary] = useState<ReplaySummary | null>(null);
  const [positions, setPositions] = useState<PositionSummary[]>([]);
  const [autoRunning, setAutoRunning] = useState(false);
  const [verifyEconomicParity, setVerifyEconomicParity] = useState(false);
  const [showAllSignals, setShowAllSignals] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const runSerialRef=useRef(0);
  const pendingRunRef=useRef<{receipt:ReplayChunkReceipt;processing:boolean}|null>(null);
  const scanRef = useRef<AssetUniverseScanResult | null>(null);
  const checkpointsRef = useRef<AuditCheckpoint[]>([]);
  const executionsRef = useRef<AuditExecution[]>([]);
  const pathRef = useRef<AuditPathPoint[]>([]);
  const signalsRef = useRef<AuditSignal[]>([]);
  const configRef = useRef<AuditConfig | null>(null);
  const storageRef = useRef<ReplayStorageSnapshot | null>(null);
  const chunkEndsRef = useRef<string[]>([]);
  const autoRunningRef = useRef(false);
  const autoTimerRef = useRef<number | null>(null);

  useEffect(() => { checkpointsRef.current = checkpoints; }, [checkpoints]);
  useEffect(() => { executionsRef.current = executions; }, [executions]);
  useEffect(() => { pathRef.current = path; }, [path]);
  useEffect(() => { signalsRef.current = signals; }, [signals]);
  useEffect(() => { autoRunningRef.current = autoRunning; }, [autoRunning]);
  useEffect(() => { if (scenario.source === 'ZERO') setInitialCapital(Math.max(1, capitalEur).toFixed(2)); }, [capitalEur, scenario.source]);
  useEffect(() => () => { pendingRunRef.current=null; workerRef.current?.terminate(); workerRef.current=null; if (autoTimerRef.current != null) window.clearTimeout(autoTimerRef.current); }, []);
  useEffect(()=>{const changed=(e:StorageEvent)=>{if(e.storageArea===localStorage&&(e.key===STORAGE_KEY||e.key===LEGACY_STORAGE_KEY||e.key===null)&&storageRef.current&&!sameReplayStorage(storageRef.current,replayStorageSnapshot()))setWarning(REPLAY_AUDIT_STORAGE_CHANGED);};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed)},[]);
  useEffect(() => {
    const sync = () => { if (status === 'IDLE') setCashBenchmarkAnnualPct(CashBenchmarkService.load()); };
    window.addEventListener(CASH_BENCHMARK_UPDATED_EVENT, sync as EventListener);
    return () => window.removeEventListener(CASH_BENCHMARK_UPDATED_EVENT, sync as EventListener);
  }, [status]);

  useEffect(() => {
    storageRef.current=replayStorageSnapshot();
    const saved = loadPersistedAudit();
    if (saved) {
      if (isReadableReplayProjection(saved)) { setError(REPLAY_READABLE_PROJECTION_NOTICE); return; }
      if (replayAuditHasExternalFlows(saved)) { setError(REPLAY_AUDIT_FLOW_UNSUPPORTED); return; }
      const mode = savedCashMode(saved);
      const restoredSource = savedPortfolioSource(saved);
      const restoredPortfolio = saved.initialPortfolio;
      setStartDate(saved.startDate); setFrequency(saved.frequency); setRunMode(saved.runMode); setDurationMonths(saved.durationMonths); setChunkDays(saved.chunkDays); setInitialCapital(saved.initialCapitalEur.toFixed(2)); setCashBenchmarkMode(mode);
      setScenario({
        source: restoredSource,
        simulationMode: savedSimulationMode(saved),
        cashEur: restoredPortfolio?.cashEur ?? 0,
        allocations: restoredPortfolio?.allocations ?? []
      });
      if (Number.isFinite(Number(saved.cashBenchmarkAnnualPct))) setCashBenchmarkAnnualPct(Number(saved.cashBenchmarkAnnualPct));
      if (!saved.cashBenchmarkMode) setWarning('Esta sesión se creó antes de registrar el modo de cash y se conserva como TAE fija. Para usar BCE histórico prepara una sesión nueva.');
      setCheckpoints(saved.checkpoints ?? []); setExecutions(saved.executions ?? []); setPath(saved.path ?? []); setSignals(saved.signals ?? []); setSummary(saved.summary ?? null); setPositions(saved.positions ?? []);
      checkpointsRef.current = saved.checkpoints ?? []; executionsRef.current = saved.executions ?? []; pathRef.current = saved.path ?? []; signalsRef.current = saved.signals ?? [];
      if (!hasCurrentReplayAuditValuation(saved)) { setWarning(REPLAY_AUDIT_VALUATION_LEGACY_NOTICE); setMessage('Prueba anterior disponible para consulta y exportación.'); }
      else setMessage(`Hay ${saved.checkpoints?.length ?? 0} checkpoints guardados. Pulsa “Preparar / reanudar” para continuar.`);
      return;
    }
    const legacy = loadLegacyAudit();
    if (legacy?.version === 2) {
      if (replayAuditHasExternalFlows(legacy)) { setError(REPLAY_AUDIT_FLOW_UNSUPPORTED); return; }
      setStartDate(legacy.startDate); setFrequency(legacy.frequency); setRunMode(legacy.runMode); setDurationMonths(legacy.durationMonths); setChunkDays(legacy.chunkDays); setInitialCapital(Number(legacy.initialCapitalEur).toFixed(2)); setCashBenchmarkMode('FIXED_USER_RATE');
      setScenario(DEFAULT_REPLAY_SCENARIO);
      setCheckpoints(legacy.checkpoints ?? []); setExecutions(legacy.executions ?? []);
      checkpointsRef.current = legacy.checkpoints ?? []; executionsRef.current = legacy.executions ?? [];
      setWarning(REPLAY_AUDIT_VALUATION_LEGACY_NOTICE);
      setMessage('He recuperado los checkpoints anteriores; no se mezclarán con una valoración nueva.');
    }
  }, []);

  const persist = async (nextCheckpoints: AuditCheckpoint[], nextExecutions: AuditExecution[], nextPath: AuditPathPoint[], nextSignals: AuditSignal[], nextSummary: ReplaySummary | null, nextPositions: PositionSummary[]) => {
    const config = configRef.current;
    if (!config || !storageRef.current) throw Error(REPLAY_AUDIT_STORAGE_CHANGED);
    const serialized=JSON.stringify({ version: 4, ...config, checkpoints: nextCheckpoints, executions: nextExecutions, path: nextPath, signals: nextSignals, summary: nextSummary, positions: nextPositions } satisfies PersistedAudit);
    const activeWorker=workerRef.current;
    const saved=await writeReplayStorage(storageRef.current,serialized,false,()=>activeWorker!==null&&workerRef.current===activeWorker);
    storageRef.current=saved.snapshot;
    setWarning(saved.memoryOnly?'El navegador no pudo guardar toda la trayectoria; está disponible solo en esta pestaña. Exporta el JSON antes de cerrarla.':null);
    return saved.memoryOnly;
  };

  const nextPendingEnd = (points = checkpointsRef.current): string | null => {
    const done = new Set(points.map(item => item.requestedEndDate));
    return chunkEndsRef.current.find(date => !done.has(date)) ?? null;
  };
  const postRun = (endDate: string) => {
    if (!workerRef.current||pendingRunRef.current||!configRef.current||!scanRef.current) return;
    if (!storageRef.current || !sameReplayStorage(storageRef.current,replayStorageSnapshot())) { setError(REPLAY_AUDIT_STORAGE_CHANGED); setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current=false; workerRef.current.terminate(); workerRef.current=null; return; }
    const receipt=buildReplayChunkReceipt(++runSerialRef.current,endDate,configRef.current,scanRef.current.acceptedDataset);
    pendingRunRef.current={receipt,processing:false};
    setError(null); setStatus('RUNNING');
    setMessage(`Calculando tramo hasta ${endDate}. La interfaz permanece separada del cálculo.`);
    workerRef.current.postMessage({ type: 'RUN', endDate, runId:receipt.runId, verifyEconomicParity: verifyEconomicParity && endDate === chunkEndsRef.current[chunkEndsRef.current.length - 1] });
  };
  const scheduleNextAuto = () => {
    if (!autoRunningRef.current) return;
    const next = nextPendingEnd();
    if (!next) { setAutoRunning(false); autoRunningRef.current = false; setStatus('DONE'); return; }
    if (autoTimerRef.current != null) window.clearTimeout(autoTimerRef.current);
    autoTimerRef.current = window.setTimeout(() => { if (autoRunningRef.current) postRun(next); }, AUTO_PAUSE_MS);
  };

  const finishWorkerResult = async (requestedEndDate: string, result: DynamicHistoricalReplayResult, origin:Worker, transaction:NonNullable<typeof pendingRunRef.current>) => {
    const scan = scanRef.current;
    if (!scan) { setError('Se perdió el dataset REAL de la sesión. Prepara de nuevo.'); setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current = false; return; }
    if (replayAuditHasExternalFlows(result)) { setError(REPLAY_AUDIT_FLOW_UNSUPPORTED); setStatus('READY'); setAutoRunning(false); autoRunningRef.current = false; return; }

    if (configRef.current?.simulationMode === 'CUSTODIA_ENGINE' && result.researchPriceVolumeOutcomes?.version !== REPLAY_WAIT_PRICE_VOLUME_VERSION) {
      setError('Resultado sin diagnóstico precio-volumen obligatorio. No se reemplaza el último checkpoint válido. Actualiza la aplicación antes de continuar.');
      setStatus('READY'); setAutoRunning(false); autoRunningRef.current = false; return;
    }

    const currentExecutions = result.signals.filter(signal => signal.executed && signal.executionDate && MATERIAL_ACTIONS.has(signal.action)).map(toAuditExecution).sort((a, b) => a.executionDate.localeCompare(b.executionDate) || a.id.localeCompare(b.id));
    const currentById = new Map(currentExecutions.map(item => [item.id, item]));
    for (const previous of executionsRef.current) {
      const current = currentById.get(previous.id);
      if (!current || current.signature !== previous.signature) {
        setError(`INCONSISTENCIA DE AUDITORÍA: una ejecución guardada (${previous.executionDate} ${previous.ticker} ${previous.action}) desapareció o cambió. El programa no continuará silenciosamente.`);
        setStatus('READY'); setAutoRunning(false); autoRunningRef.current = false; return;
      }
    }

    const currentSignals = result.signals.map(toAuditSignal).sort((a, b) => a.signalDate.localeCompare(b.signalDate) || a.id.localeCompare(b.id));
    let nextPath:AuditPathPoint[];
    try { nextPath=buildPath(result,scan,currentExecutions,configRef.current?.startDate??startDate); }
    catch(e){setError(e instanceof Error?e.message:String(e));setStatus('READY');setAutoRunning(false);autoRunningRef.current=false;return false;}
    const lastPath = nextPath.at(-1);
    const assetValuesEur = lastPath?.assetValuesEur ?? {};
    const checkpoint: AuditCheckpoint = {
      requestedEndDate,
      endDate: result.endDate,
      finalValueEur: result.finalValueEur,
      totalReturnPct: result.totalReturnPct,
      cashEur: lastPath?.cashEur ?? result.finalValueEur,
      cashBenchmarkEur: lastPath?.cashBenchmarkEur ?? result.allCashFinalEur,
      maxDrawdownPct: result.decisionPathMaxDrawdownPct,
      decisions: result.decisions,
      cumulativeExecutions: currentExecutions.length,
      assetValuesEur
    };
    const nextCheckpoints = [...checkpointsRef.current.filter(item => item.requestedEndDate !== requestedEndDate), checkpoint].sort((a, b) => a.requestedEndDate.localeCompare(b.requestedEndDate));
    const holdTax=configRef.current?.valuationTaxSettings;
    const exactHold = buildExactInitialHold({ scan, executions: currentExecutions, initialCapitalEur: result.initialCapitalEur, accountingStartDate:result.startDate, endDate: result.endDate,
      ...(holdTax?{cashSettings:{mode:result.cashBenchmarkMode,fixedAnnualPct:result.cashBenchmarkFixedAnnualPct,tax:holdTax}}:{}) });
    const exactHoldFinal = result.initialPortfolioSource && result.initialPortfolioSource !== 'ZERO' ? result.staticBuyHoldFinalEur : exactHold.finalEur;
    const exactHoldReturn = result.initialPortfolioSource && result.initialPortfolioSource !== 'ZERO' ? result.staticBuyHoldReturnPct : exactHold.returnPct;
    const exactHoldDate = result.initialPortfolioSource && result.initialPortfolioSource !== 'ZERO' ? result.startDate : exactHold.firstDate;
    const nextSummary: ReplaySummary = {
      structuralCoreBenchmark: buildStructuralCoreBenchmarkReceipt(result),
      endDate: result.endDate,
      engineFinalEur: result.finalValueEur,
      engineProfitEur: result.finalValueEur - result.initialCapitalEur,
      engineReturnPct: result.totalReturnPct,
      engineMaxDrawdownPct: result.decisionPathMaxDrawdownPct,
      engineFeesEur: result.totalFeesEur,
      engineTaxEur: result.totalEstimatedTaxEur,
      engineTransferredEur: result.totalTransferredEur,
      exactHoldFinalEur: exactHoldFinal,
      exactHoldProfitEur: exactHoldFinal == null ? null : exactHoldFinal - result.initialCapitalEur,
      exactHoldReturnPct: exactHoldReturn,
      advantageEur: exactHoldFinal == null ? null : result.finalValueEur - exactHoldFinal,
      advantagePctPoints: exactHoldReturn == null ? null : result.totalReturnPct - exactHoldReturn,
      taxMethod: result.taxMethod,
      initialPortfolioDate: exactHoldDate,
      ...((!result.initialPortfolioSource||result.initialPortfolioSource==='ZERO')&&exactHold.unavailableReason?{exactHoldUnavailableReason:exactHold.unavailableReason}:{}),
      ...(result.firstCausalDecisionDate ? { accountingStartDate: result.startDate, firstCausalDecisionDate: result.firstCausalDecisionDate } : {})
    };
    const coreSelectionReport = configRef.current?.simulationMode === 'CUSTODIA_ENGINE'
      ? buildReplayCoreSelectionReport(result.coreSelectionAudit, { startDate: configRef.current.startDate, endDate: result.endDate, frequency: result.frequency, initialCapitalEur: result.initialCapitalEur, decisionCount: result.decisions })
      : null;
    const rotationExecutionReport = configRef.current?.simulationMode === 'CUSTODIA_ENGINE'
      ? buildReplayRotationExecutionReport(result.rotationExecutionAudit, {startDate:configRef.current.startDate,endDate:result.endDate,frequency:result.frequency,initialCapitalEur:result.initialCapitalEur,decisionCount:result.decisions}, {signals:currentSignals,executions:currentExecutions})
      : null;
    Object.assign(nextSummary, {
      ...(rotationExecutionReport ? { rotationExecutionReport } : {}),
      ...(coreSelectionReport ? { coreSelectionReport } : {}),
      timingStateCounts: result.timingStateCounts,
      deploymentHorizons: result.deploymentHorizons,
      ...(result.researchPriceVolumeOutcomes ? { researchPriceVolumeOutcomes: result.researchPriceVolumeOutcomes } : {})
    });
    let nextPositions: PositionSummary[];
    let memoryOnly=false;
    try { nextPositions=buildPositionSummaries(scan, currentExecutions, result.endDate); memoryOnly=await persist(nextCheckpoints, currentExecutions, nextPath, currentSignals, nextSummary, nextPositions); }
    catch (e) {
      setError(e instanceof Error?e.message:String(e)); setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current=false;
      workerRef.current?.terminate(); workerRef.current=null; return false;
    }
    if(workerRef.current!==origin||pendingRunRef.current!==transaction)return false;
    setExecutions(currentExecutions); setSignals(currentSignals); setPath(nextPath); setCheckpoints(nextCheckpoints); setSummary(nextSummary); setPositions(nextPositions);
    executionsRef.current = currentExecutions; signalsRef.current = currentSignals; pathRef.current = nextPath; checkpointsRef.current = nextCheckpoints;

    const complete = nextCheckpoints.length >= chunkEndsRef.current.length;
    if (complete) {
      setStatus('DONE'); setAutoRunning(false); autoRunningRef.current = false;
      setMessage(`Replay completado: ${nextCheckpoints.length}/${chunkEndsRef.current.length} checkpoints. Trayectoria completa: ${nextPath.length} sesiones.`);
      return true;
    }
    setStatus('READY');
    setMessage(`Checkpoint ${result.endDate} ${memoryOnly?'en memoria':'guardado'} · ${nextPath.length} sesiones visibles · ${currentSignals.length} señales · ${currentExecutions.length} operaciones.`);
    if (runMode === 'AUTO' && autoRunningRef.current) scheduleNextAuto();
    return true;
  };

  const prepare = async () => {
    if (portfolioValuationPendingRef.current || status === 'LOADING_DATA' || status === 'RUNNING') return;
    if (replayAuditHasExternalFlows(loadPersistedAudit()) || replayAuditHasExternalFlows(loadLegacyAudit())) { setError(REPLAY_AUDIT_FLOW_UNSUPPORTED); return; }
    const scenarioPortfolio: DynamicReplayInitialPortfolio | undefined = scenario.source === 'ZERO' ? undefined : {
      source: scenario.source,
      cashEur: Math.max(0, Number(scenario.cashEur) || 0),
      allocations: scenario.allocations.map(row => ({ assetId: row.assetId, amountEur: Math.max(0, Number(row.amountEur) || 0) })).filter(row => row.assetId && row.amountEur > 0)
    };
    const scenarioCapital = scenarioPortfolio
      ? scenarioPortfolio.cashEur + scenarioPortfolio.allocations.reduce((sum, row) => sum + row.amountEur, 0)
      : Number(initialCapital);
    const capital = scenarioCapital; const duration = Math.trunc(Number(durationMonths)); const days = Math.trunc(Number(chunkDays));
    if (!(capital > 0)) { setError(scenario.source === 'ZERO' ? 'El capital inicial debe ser mayor que cero.' : 'La cartera inicial debe contener cash o al menos una posición con importe mayor que cero.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || startDate >= today()) { setError('Elige una fecha pasada válida.'); return; }
    if (!(duration >= 1 && duration <= 120)) { setError('La duración total debe estar entre 1 y 120 meses.'); return; }
    if (!(days >= 1 && days <= 365)) { setError('El tramo debe estar entre 1 y 365 días.'); return; }
    if (cashBenchmarkMode === 'FIXED_USER_RATE' && !(cashBenchmarkAnnualPct >= 0 && cashBenchmarkAnnualPct <= 50)) { setError('La TAE debe estar entre 0% y 50%.'); return; }
    const finalDate = earlierDate(addMonths(startDate, duration), today());
    if (finalDate <= startDate) { setError('La duración elegida no deja un periodo válido.'); return; }

    const config: AuditConfig = {
      engineValuationVersion: REPLAY_AUDIT_VALUATION_VERSION,
      valuationRiskProfile: riskProfile,
      valuationHorizonYears: horizonYears,
      valuationTaxSettings: SpanishTaxSettingsService.load(),
      startDate,
      frequency,
      runMode,
      durationMonths: duration,
      chunkDays: days,
      initialCapitalEur: capital,
      cashBenchmarkMode,
      cashBenchmarkAnnualPct,
      simulationMode: scenario.simulationMode,
      initialPortfolioSource: scenario.source,
      initialPortfolio: scenarioPortfolio
    };
    const stored = loadPersistedAudit();
    const storedSnapshot=replayStorageSnapshot();
    const storedRaw = storedSnapshot.current, legacyRaw = storedSnapshot.legacy;
    if (storedRaw !== null || legacyRaw !== null) {
      if (isReadableReplayProjection(stored)) { setError(REPLAY_READABLE_PROJECTION_NOTICE); return; }
      if (!hasCurrentReplayAuditValuation(stored)) { setError(REPLAY_AUDIT_VALUATION_LEGACY_NOTICE); return; }
      if (!sameConfiguration(stored, config)) { setError('La configuración no coincide con la prueba guardada. Exporta la prueba y pulsa Nueva sesión para calcular otra.'); return; }
    }
    setError(null); setWarning(days > 90 ? 'Has elegido un tramo grande; cada checkpoint puede tardar más.' : null); setStatus('LOADING_DATA'); setMessage('Descargando una sola vez el histórico REAL necesario…');
    try {
      const from = warmupDate(startDate);
      const nextScan = await AssetUniverseScanner.scan(EUR_PORTFOLIO_DISCOVERY_UNIVERSE, from, finalDate, { forceRefresh: false, concurrency: 3, maxSelected: 12, minimumBars: 252, maxDataAgeDays: 7 });
      if (nextScan.acceptedDataset.assets.length < 1) throw new Error('No hay instrumentos con histórico REAL suficiente para ese periodo.');
      for (const allocation of scenarioPortfolio?.allocations ?? []) {
        if (!nextScan.acceptedDataset.assets.some(asset => asset.assetId === allocation.assetId)) {
          const label = EUR_PORTFOLIO_DISCOVERY_UNIVERSE.find(asset => asset.assetId === allocation.assetId)?.ticker ?? allocation.assetId;
          throw new Error(`No hay histórico REAL suficiente para iniciar ${label} en la fecha elegida.`);
        }
      }
      setCoverage({ accepted: nextScan.accepted, scanned: nextScan.scanned, from }); scanRef.current = nextScan;
      const ends = buildChunkEnds(startDate, finalDate, days); setChunkEnds(ends); chunkEndsRef.current = ends;

      if (!sameReplayStorage(storedSnapshot,replayStorageSnapshot())) throw new Error('La prueba guardada cambió durante la preparación. Vuelve a abrir la sesión; no se ha sobrescrito.');
      const saved = loadPersistedAudit();
      const resume = sameConfiguration(saved, config);
      const restoredCheckpoints = resume ? (saved?.checkpoints ?? []).filter(item => ends.includes(item.requestedEndDate)) : [];
      const restoredExecutions = resume ? saved?.executions ?? [] : [];
      const restoredPath = resume ? saved?.path ?? [] : [];
      const restoredSignals = resume ? saved?.signals ?? [] : [];
      setCheckpoints(restoredCheckpoints); setExecutions(restoredExecutions); setPath(restoredPath); setSignals(restoredSignals); setSummary(resume ? saved?.summary ?? null : null); setPositions(resume ? saved?.positions ?? [] : []);
      checkpointsRef.current = restoredCheckpoints; executionsRef.current = restoredExecutions; pathRef.current = restoredPath; signalsRef.current = restoredSignals; configRef.current = config; storageRef.current=storedSnapshot;
      // No implicit deletion or replacement of a saved audit.

      pendingRunRef.current=null;
      workerRef.current?.terminate();
      const worker = new Worker(new URL('../workers/historicalReplayAudit.worker.ts', import.meta.url), { type: 'module' });
      workerRef.current = worker;
      worker.onmessage = async (event: MessageEvent<WorkerResponse>) => {
        if(workerRef.current!==worker)return;
        const response = event.data;
        if (response.type === 'READY') {
          if(pendingRunRef.current)return;
          if (!hasCurrentReplayAuditValuation(response)) { worker.terminate(); workerRef.current = null; setError('Versión de valoración incompatible. Actualiza la aplicación.'); setStatus('IDLE'); return; }
          if (config.simulationMode === 'CUSTODIA_ENGINE' && response.researchPriceVolumeVersion !== REPLAY_WAIT_PRICE_VOLUME_VERSION) {
            worker.terminate(); workerRef.current = null;
            setError('El proceso de replay no corresponde a la versión del diagnóstico precio-volumen. Actualiza la aplicación antes de ejecutar el cálculo.');
            setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current = false; return;
          }
          const alreadyDone = checkpointsRef.current.length >= ends.length;
          setStatus(alreadyDone ? 'DONE' : 'READY');
          const cashLabel = cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0' ? cashBenchmarkModeLabel(cashBenchmarkMode) : `${cashBenchmarkAnnualPct.toFixed(2)}% TAE fija`;
          const sourceLabel = scenario.source === 'ZERO' ? 'desde cero' : scenario.source === 'CURRENT_PORTFOLIO' ? 'cartera actual' : 'cartera manual';
          const simulationLabel = scenario.simulationMode === 'CUSTODIA_ENGINE' ? 'Motor Custodia' : 'Mantener cartera';
          setMessage(alreadyDone ? `La sesión ya contiene ${ends.length}/${ends.length} checkpoints.` : checkpointsRef.current.length ? `Reanudado: ${checkpointsRef.current.length}/${ends.length} checkpoints · ${pathRef.current.length} sesiones visibles.` : `Preparado: ${ends.length} checkpoints · ${sourceLabel} · ${simulationLabel} · cash ${cashLabel}.`);
        } else if (response.type === 'RESULT') {
          const pending=pendingRunRef.current;
          if(!pending||pending.processing)return;
          if(response.runId!=null&&response.runId!==pending.receipt.runId)return;
          if(!hasCurrentReplayAuditValuation(response)||!replayChunkReceiptMatches(pending.receipt,response)){
            pendingRunRef.current=null; setError('Resultado no corresponde al tramo solicitado; se conserva el último checkpoint.');setStatus('READY');setAutoRunning(false);autoRunningRef.current=false;return;
          }
          pending.processing=true;
          let accepted;
          try{accepted=await finishWorkerResult(response.requestedEndDate,response.result,worker,pending);}
          finally{if(pendingRunRef.current===pending)pendingRunRef.current=null;}
          if(!accepted||workerRef.current!==worker)return;
          const parity = response.result.notes.find(note => note.startsWith('ECONOMIC_PARITY_PASS:'));
          if (parity) setMessage(parity);
        }
        else if (response.type === 'ERROR') {
          const pending=pendingRunRef.current;
          if(pending&&(pending.processing||(response.runId!=null&&response.runId!==pending.receipt.runId)))return;
          if(!pending&&response.requestedEndDate!=null)return;
          if(pending&&(response.runId!==pending.receipt.runId||response.requestedEndDate!==pending.receipt.requestedEndDate)){
            pendingRunRef.current=null;setError('Respuesta de error no corresponde al tramo solicitado; se conserva el último checkpoint.');setStatus('READY');setAutoRunning(false);autoRunningRef.current=false;return;
          }
          pendingRunRef.current=null;
          const failure = replayWorkerFailurePresentation(response.error, response.requestedEndDate, checkpointsRef.current.at(-1)?.endDate);
          setError(failure.error); setMessage(failure.progress); setStatus('READY');
          setAutoRunning(false); autoRunningRef.current = false;
          if (autoTimerRef.current != null) window.clearTimeout(autoTimerRef.current);
          autoTimerRef.current = null;
        }
      };
      worker.onerror = event => { if(workerRef.current!==worker)return;pendingRunRef.current=null;setError(`El proceso aislado falló: ${event.message || 'WORKER_ERROR'}.`); setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current = false; };
      worker.postMessage({
        type: 'INIT', engineValuationVersion: REPLAY_AUDIT_VALUATION_VERSION, dataset: nextScan.acceptedDataset, catalog: EUR_PORTFOLIO_DISCOVERY_UNIVERSE.filter(asset => asset.currency === 'EUR'), startDate, frequency,
        initialCapitalEur: capital, riskProfile, horizonYears, cashBenchmarkMode, cashBenchmarkAnnualPct, minimumBars: 252,
        taxSettings: config.valuationTaxSettings, simulationMode: scenario.simulationMode, initialPortfolio: scenarioPortfolio
      });
    } catch (e: any) { setError(e?.message || String(e)); setStatus('IDLE'); }
  };

  const runNextChunk = () => { if (status !== 'READY' || !workerRef.current) return; const next = nextPendingEnd(); if (!next) { setStatus('DONE'); return; } postRun(next); };
  const startAutomatic = () => { if (status !== 'READY' || !workerRef.current) return; setAutoRunning(true); autoRunningRef.current = true; const next = nextPendingEnd(); if (!next) { setStatus('DONE'); setAutoRunning(false); autoRunningRef.current = false; return; } postRun(next); };
  const pauseAutomatic = () => { setAutoRunning(false); autoRunningRef.current = false; if (autoTimerRef.current != null) window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; setMessage(status === 'RUNNING' ? 'Pausa solicitada: terminará este tramo y no iniciará el siguiente.' : 'Ejecución automática pausada.'); };
  const cancelCurrentWorker = () => { pendingRunRef.current=null;workerRef.current?.terminate(); workerRef.current = null; setAutoRunning(false); autoRunningRef.current = false; setStatus('IDLE'); setMessage('Tramo cancelado. Los checkpoints anteriores siguen guardados.'); };
  const reset = async () => {
    if (portfolioValuationPendingRef.current) return;
    const expected=replayStorageSnapshot();
    if(storageRef.current&&!sameReplayStorage(storageRef.current,expected)){setError(REPLAY_AUDIT_STORAGE_CHANGED);return;}
    if ((expected.current !== null || expected.legacy !== null) && !window.confirm('Se sustituirá la prueba guardada. Exporta su JSON antes si quieres conservarla. ¿Iniciar sesión nueva?')) return;
    pendingRunRef.current=null;workerRef.current?.terminate(); workerRef.current = null; if (autoTimerRef.current != null) window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; scanRef.current = null; configRef.current = null; chunkEndsRef.current = [];
    try { await writeReplayStorage(expected,null,true); } catch(e) { setError(e instanceof Error?e.message:String(e)); setStatus('IDLE'); return; }
    storageRef.current=null;
    setStatus('IDLE'); setAutoRunning(false); autoRunningRef.current = false; setScenario(DEFAULT_REPLAY_SCENARIO); setCashBenchmarkMode(DEFAULT_REPLAY_CASH_BENCHMARK_MODE); setCashBenchmarkAnnualPct(CashBenchmarkService.load()); setMessage(''); setError(null); setWarning(null); setCoverage(null); setChunkEnds([]); setCheckpoints([]); setExecutions([]); setPath([]); setSignals([]); setSummary(null); setPositions([]); setSelectedAssetId(null);
    checkpointsRef.current = []; executionsRef.current = []; pathRef.current = []; signalsRef.current = [];
  };

  const assetLegend = useMemo(() => {
    const map = new Map<string, { assetId: string; ticker: string; label: string; color: string }>();
    for (const execution of executions) if (!map.has(execution.assetId)) {
      const index = map.size;
      map.set(execution.assetId, { assetId: execution.assetId, ticker: execution.ticker, label: catalogueLabel(execution.assetId, execution.ticker), color: ASSET_COLORS[index % ASSET_COLORS.length] });
    }
    return [...map.values()].sort((a, b) => a.ticker.localeCompare(b.ticker));
  }, [executions]);
  const assetChartKeys = useMemo(() => new Map(assetLegend.map((asset, index) => [asset.assetId, `asset_${index}`])), [assetLegend]);
  const chartData = useMemo(() => path.map(point => {
    const row: Record<string, string | number> = { date: point.date, patrimonio: point.equityEur, cash: point.cashEur, cuenta: point.cashBenchmarkEur };
    for (const asset of assetLegend) row[assetChartKeys.get(asset.assetId)!] = point.assetValuesEur[asset.assetId] ?? 0;
    return row;
  }), [path, assetLegend, assetChartKeys]);
  const visibleSignals = useMemo(() => showAllSignals ? signals : signals.filter(signal => MATERIAL_ACTIONS.has(signal.action)), [signals, showAllSignals]);

  const completed = checkpoints.length; const total = chunkEnds.length; const progressPct = total > 0 ? Math.min(100, completed / total * 100) : 0; const controlsLocked = status !== 'IDLE';
  const scenarioCapital = scenario.source === 'ZERO' ? Number(initialCapital) : Math.max(0, scenario.cashEur) + scenario.allocations.reduce((sum, row) => sum + Math.max(0, Number(row.amountEur) || 0), 0);
  const updateCashBenchmark = (value: number) => {
    const next = CashBenchmarkService.set(value);
    setCashBenchmarkAnnualPct(next);
  };
  const replayCashLabel = cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0'
    ? cashBenchmarkModeLabel(cashBenchmarkMode)
    : `${cashBenchmarkAnnualPct.toFixed(2)}% TAE fija`;
  const scenarioLabel = `${scenario.source === 'ZERO' ? 'DESDE CERO' : scenario.source === 'CURRENT_PORTFOLIO' ? 'MI CARTERA ACTUAL' : 'MANUAL'} · ${scenario.simulationMode === 'CUSTODIA_ENGINE' ? 'MOTOR CUSTODIA' : 'MANTENER CARTERA'}`;

  return <section className="mt-5 rounded-2xl border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-950/20 via-slate-900 to-slate-950 p-5">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="max-w-3xl"><div className="flex items-center gap-2"><Activity className="h-5 w-5 text-fuchsia-300"/><h2 className="font-bold text-white">Replay histórico auditado · manual o automático</h2></div><p className="mt-1 text-[11px] text-slate-400">La gráfica conserva todas las sesiones desde la fecha inicial. Incluye patrimonio, cash real del motor y la referencia 100% en cuenta remunerada. La política de remuneración forma parte de la configuración de esta sesión.</p></div>
      <span className="flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-3 py-1 text-[9px] font-black text-emerald-200"><ShieldCheck className="h-3 w-3"/> AUDITORÍA PERSISTENTE</span>
    </div>

    <div className="mt-4 grid gap-3 md:grid-cols-4 xl:grid-cols-8">
      <label className="text-[10px] text-slate-400">Fecha inicial<input type="date" value={startDate} disabled={controlsLocked} max={today()} onChange={e => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"/></label>
      <label className="text-[10px] text-slate-400">Duración total (meses)<input type="number" min="1" max="120" step="1" value={durationMonths} disabled={controlsLocked} onChange={e => setDurationMonths(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"/></label>
      <label className="text-[10px] text-slate-400">Frecuencia de decisiones<select value={frequency} disabled={controlsLocked || scenario.simulationMode === 'HOLD_ONLY'} onChange={e => setFrequency(e.target.value as DynamicReplayFrequency)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"><option value="MONTHLY">Mensual</option><option value="WEEKLY">Semanal</option><option value="DAILY">Cada sesión</option><option value="QUARTERLY">Trimestral</option></select></label>
      <label className="text-[10px] text-slate-400">Tramo de cálculo (días)<input type="number" min="1" max="365" step="1" value={chunkDays} disabled={controlsLocked} onChange={e => setChunkDays(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"/><span className="mt-1 block text-[8px] text-slate-600">Editable: 3, 7, 12, 25, 45…</span></label>
      <label className="text-[10px] text-slate-400">Modo de ejecución<select value={runMode} disabled={controlsLocked} onChange={e => setRunMode(e.target.value as RunMode)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"><option value="MANUAL">Manual · revisar cada tramo</option><option value="AUTO">Automático · encadenar</option></select></label>
      <label className="text-[10px] text-slate-400">Capital inicial<input type="number" min="1" step="100" value={scenario.source === 'ZERO' ? initialCapital : scenarioCapital.toFixed(2)} disabled={controlsLocked || scenario.source !== 'ZERO'} onChange={e => setInitialCapital(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white disabled:opacity-60"/><span className="mt-1 block text-[8px] text-slate-600">{scenario.source === 'ZERO' ? 'Editable.' : 'Calculado: posiciones + cash.'}</span></label>
      <label className="text-[10px] text-sky-300">Cash del replay<select value={cashBenchmarkMode} disabled={controlsLocked} onChange={e => setCashBenchmarkMode(e.target.value as CashBenchmarkMode)} className="mt-1 w-full rounded-lg border border-sky-500/30 bg-slate-950 px-3 py-2 text-xs font-bold text-sky-100 disabled:opacity-60"><option value="HISTORICAL_ECB_DFR_FLOOR_0">Histórico BCE · DFR suelo 0%</option><option value="FIXED_USER_RATE">TAE fija configurada</option></select><span className="mt-1 block text-[8px] text-slate-600">Histórico = tasa fechada; fija = escenario contrafactual.</span></label>
      <label className="text-[10px] text-sky-300">Cuenta remunerada · % TAE<input type="number" min="0" max="50" step="0.1" value={cashBenchmarkAnnualPct} disabled={controlsLocked || cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0'} onChange={e => updateCashBenchmark(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-sky-500/30 bg-slate-950 px-3 py-2 text-xs font-bold text-sky-100 disabled:opacity-60"/><span className="mt-1 block text-[8px] text-slate-600">{cashBenchmarkMode === 'HISTORICAL_ECB_DFR_FLOOR_0' ? 'No se usa: la tasa varía por fecha.' : 'Constante durante este replay.'}</span></label>
    </div>

    <ReplayInitialPortfolioControls value={scenario} disabled={controlsLocked} onChange={setScenario} onLoadingCurrentChange={onPortfolioValuationPending}/>
    <div className="mt-2 text-[9px] font-bold text-violet-300">ESCENARIO: {scenarioLabel}</div>
    <p className="mt-2 text-[10px] text-slate-400">Las nuevas pruebas valoran el efectivo a partir de los movimientos contabilizados por el motor. La comparación con mantener cartera y el benchmark de efectivo conservan su propio cálculo.</p>
    {scenario.simulationMode === 'CUSTODIA_ENGINE' && <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-100" aria-label="Hipótesis fiscal del replay">{REPLAY_FISCAL_METHOD_NOTICE}</p>}

    <div className="mt-3 flex flex-wrap gap-2">
      <label className="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={verifyEconomicParity} disabled={controlsLocked || scenario.simulationMode === 'HOLD_ONLY'} onChange={e => setVerifyEconomicParity(e.target.checked)}/>Verificar equivalencia económica (solo último tramo; cálculo adicional)</label>
      {status === 'IDLE' && <button type="button" onClick={() => void prepare()} disabled={portfolioValuationPending} className="flex min-h-11 items-center gap-2 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-4 py-2 text-xs font-bold text-fuchsia-100"><PlayCircle className="h-4 w-4"/>{portfolioValuationPending ? 'Valorando cartera…' : 'Preparar / reanudar'}</button>}
      {status === 'LOADING_DATA' && <button disabled className="flex min-h-11 items-center gap-2 rounded-xl border border-fuchsia-500/20 px-4 py-2 text-xs text-fuchsia-200 opacity-70"><Loader2 className="h-4 w-4 animate-spin"/>Cargando histórico REAL…</button>}
      {status === 'READY' && runMode === 'MANUAL' && <button type="button" onClick={runNextChunk} className="flex min-h-11 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-100"><PlayCircle className="h-4 w-4"/>Ejecutar siguiente tramo</button>}
      {status === 'READY' && runMode === 'AUTO' && !autoRunning && <button type="button" onClick={startAutomatic} className="flex min-h-11 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-100"><PlayCircle className="h-4 w-4"/>Iniciar / continuar automático</button>}
      {runMode === 'AUTO' && autoRunning && <button type="button" onClick={pauseAutomatic} className="flex min-h-11 items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-100"><Pause className="h-4 w-4"/>Pausar automático</button>}
      {status === 'RUNNING' && <button type="button" onClick={cancelCurrentWorker} className="flex min-h-11 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-100"><Square className="h-4 w-4"/>Cancelar tramo actual</button>}
      <button type="button" onClick={reset} disabled={portfolioValuationPending || status === 'LOADING_DATA' || status === 'RUNNING'} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-bold text-slate-300 disabled:opacity-40"><RotateCcw className="h-4 w-4"/>Nueva sesión</button>
    </div>

    {total > 0 && <div className="mt-3 rounded-lg border border-fuchsia-500/15 bg-slate-950/60 p-3"><div className="flex items-center justify-between gap-3 text-[10px] text-slate-400"><span>{message}</span><b className="shrink-0 font-mono text-fuchsia-200">{completed}/{total}</b></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-fuchsia-500 transition-all" style={{ width: `${progressPct}%` }}/></div></div>}
    {!total && message && <div className="mt-3 text-[10px] text-slate-400">{message}</div>}
    {coverage && <div className="mt-2 text-[9px] text-slate-500">Cobertura REAL: {coverage.accepted}/{coverage.scanned} instrumentos · warm-up desde {coverage.from} · cash {replayCashLabel}.</div>}
    {warning && <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-100">{warning}</div>}
    {error && <div role="alert" className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-100">{error}</div>}

    {path.length > 0 && <div className="mt-5 space-y-5">
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4 text-xs"><div className="rounded-lg bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Periodo visible</div><b>{path[0].date} → {path.at(-1)!.date}</b><div className="text-[9px] text-slate-500">{path.length} sesiones</div></div><div className="rounded-lg bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Patrimonio</div><b>{path.at(-1)!.equityEur.toFixed(2)} €</b><div className="text-[9px] text-sky-400">cash motor {path.at(-1)!.cashEur.toFixed(2)} €</div></div><div className="rounded-lg bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Señales / decisiones</div><b>{signals.length}</b></div><div className="rounded-lg bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Operaciones / posiciones iniciales</div><b>{executions.length}</b></div></div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
        <div className="mb-2"><b className="text-xs text-white">Evolución completa desde la fecha inicial</b><div className="text-[9px] text-slate-500">Patrimonio, cash del motor y alternativa 100% en cuenta se dibujan en la misma gráfica. Cada activo conserva su línea seleccionable.</div></div>
        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setSelectedAssetId(null)} className={`rounded-full border px-3 py-1 text-[9px] font-bold ${selectedAssetId == null ? 'border-white/40 bg-white/10 text-white' : 'border-slate-700 text-slate-400'}`}>Mostrar todas</button>
          {assetLegend.map(asset => <button key={asset.assetId} type="button" onClick={() => setSelectedAssetId(current => current === asset.assetId ? null : asset.assetId)} className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[9px] font-bold transition ${selectedAssetId === asset.assetId ? 'border-white/50 bg-white/10 text-white shadow-[0_0_16px_rgba(255,255,255,0.20)]' : selectedAssetId ? 'border-slate-800 text-slate-600 opacity-50' : 'border-slate-700 text-slate-300'}`}><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: asset.color, boxShadow: selectedAssetId === asset.assetId ? `0 0 12px ${asset.color}` : 'none' }}/>{asset.ticker}</button>)}
        </div>
        <div className="h-[400px] w-full"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData}><CartesianGrid strokeDasharray="3 3" opacity={0.18}/><XAxis dataKey="date" tick={{ fontSize: 9 }} minTickGap={28}/><YAxis tick={{ fontSize: 9 }}/><Tooltip formatter={(value: any, name: any) => [`${Number(value ?? 0).toFixed(2)} €`, name]}/><Line type="monotone" dataKey="patrimonio" name="Patrimonio total" dot={false} stroke="#f8fafc" strokeWidth={3}/><Line type="monotone" dataKey="cash" name={`Cash del motor · ${replayCashLabel}`} dot={false} stroke="#38bdf8" strokeWidth={2.5}/><Line type="monotone" dataKey="cuenta" name={`100% en cuenta · ${replayCashLabel}`} dot={false} stroke="#94a3b8" strokeDasharray="5 5" strokeOpacity={0.8}/>{assetLegend.map(asset => { const selected = selectedAssetId === asset.assetId; const dimmed = selectedAssetId != null && !selected; return <Line key={asset.assetId} type="monotone" dataKey={assetChartKeys.get(asset.assetId)!} name={`${asset.ticker} · posición`} dot={false} stroke={asset.color} strokeWidth={selected ? 4.5 : 2} strokeOpacity={dimmed ? 0.14 : 0.95} activeDot={{ r: selected ? 6 : 4 }}/>; })}</ComposedChart></ResponsiveContainer></div>
      </div>

      {summary && <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/10 p-4">
        <div><b className="text-sm text-white">Resumen final del periodo · Motor vs mantener cartera inicial</b><div className="mt-1 text-[9px] text-slate-500">Con cartera manual/actual, “Mantener” usa exactamente esa cartera de partida y el mismo cash remunerado. Desde cero se conserva la primera cohorte de compras ejecutadas, con su efectivo y fiscalidad independientes desde el inicio contable.</div></div>
        {summary.accountingStartDate && summary.firstCausalDecisionDate && summary.accountingStartDate < summary.firstCausalDecisionDate && (
          <div aria-label="Periodo contable y primera revisión" className="mt-2 text-[10px] text-cyan-200">Contabilidad desde {summary.accountingStartDate} · primera revisión causal {summary.firstCausalDecisionDate}. No hubo órdenes del motor antes de esa revisión.</div>
        )}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3"><div className="text-[9px] uppercase text-emerald-300">{scenario.simulationMode === 'CUSTODIA_ENGINE' ? 'Seguir el motor' : 'Mantener sin motor'}</div><div className="mt-1 text-lg font-black text-white">{summary.engineFinalEur.toFixed(2)} €</div><div className={summary.engineReturnPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{summary.engineProfitEur >= 0 ? '+' : ''}{summary.engineProfitEur.toFixed(2)} € · {summary.engineReturnPct >= 0 ? '+' : ''}{summary.engineReturnPct.toFixed(2)}%</div><div className="mt-2 text-[9px] text-slate-500">DD máx. -{summary.engineMaxDrawdownPct.toFixed(2)}% · comisiones {summary.engineFeesEur.toFixed(2)} € · impuestos ya soportados {summary.engineTaxEur.toFixed(2)} €</div></div>
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3"><div className="text-[9px] uppercase text-indigo-300">Cartera inicial · mantener</div><div className="mt-1 text-lg font-black text-white">{summary.exactHoldFinalEur == null ? 'N/D' : `${summary.exactHoldFinalEur.toFixed(2)} €`}</div><div className={(summary.exactHoldReturnPct ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{summary.exactHoldProfitEur == null ? 'N/D' : `${summary.exactHoldProfitEur >= 0 ? '+' : ''}${summary.exactHoldProfitEur.toFixed(2)} € · ${summary.exactHoldReturnPct! >= 0 ? '+' : ''}${summary.exactHoldReturnPct!.toFixed(2)}%`}</div><div className="mt-2 text-[9px] text-slate-500">Fecha de partida: {summary.initialPortfolioDate ?? 'N/D'} · sin decisiones posteriores del motor.</div>{summary.exactHoldUnavailableReason&&<p className="mt-2 text-[10px] text-amber-300">{summary.exactHoldUnavailableReason}</p>}</div>
          <div className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/5 p-3"><div className="text-[9px] uppercase text-fuchsia-300">Diferencia total vs mantener cartera inicial</div><div className={`mt-1 text-lg font-black ${(summary.advantageEur ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{summary.advantageEur == null ? 'N/D' : `${summary.advantageEur >= 0 ? '+' : ''}${summary.advantageEur.toFixed(2)} €`}</div><div className={(summary.advantagePctPoints ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{summary.advantagePctPoints == null ? 'N/D' : `${summary.advantagePctPoints >= 0 ? '+' : ''}${summary.advantagePctPoints.toFixed(2)} pp`}</div><div className="mt-2 text-[9px] text-slate-500">Incluye decisiones posteriores del motor cuando está activado. La diferencia no equivale por sí sola a “alpha por mover”: incluye los efectos de asignación, ejecución, cash, comisiones y fiscalidad. Fiscalidad: {summary.taxMethod === 'CONFIGURED_PROGRESSIVE' ? 'escala configurada' : 'reserva conservadora 30%'}.</div></div>
        </div>
      </div>}

      {summary && scenario.simulationMode === 'CUSTODIA_ENGINE' && <ReplayCoreSelectionAuditPanel report={summary.coreSelectionReport} binding={{ startDate, endDate: summary.endDate, frequency, initialCapitalEur: Number(initialCapital), decisionCount: checkpoints.at(-1)?.decisions ?? 0 }}/> }
      {summary && scenario.simulationMode === 'CUSTODIA_ENGINE' && <ReplayRotationExecutionAuditPanel report={summary.rotationExecutionReport} binding={{ startDate, endDate: summary.endDate, frequency, initialCapitalEur: scenarioCapital, decisionCount: checkpoints.at(-1)?.decisions ?? 0 }} evidence={{signals,executions}}/> }

      {positions.length > 0 && <div className="rounded-xl border border-slate-800">
        <div className="p-3"><b className="text-xs text-white">Resultado de cada posición comprada / posición inicial</b><div className="mt-1 text-[9px] text-slate-500">MFE/MAE: máximo/mínimo del resultado económico tras comisiones, sobre las compras acumuladas y valoradas a cierres reales; sin impuesto. El resultado neto resta el impuesto estimado. El coste fiscal diferido no se mezcla con la ganancia de mercado. Las posiciones definidas al inicio se muestran desde la fecha inicial y después siguen las mismas reglas del motor si Motor Custodia está activo.</div></div>
        <div className="max-h-[520px] overflow-auto border-t border-slate-800"><table className="w-full min-w-[1400px] text-[10px]"><thead className="sticky top-0 bg-slate-950 text-slate-500"><tr><th className="p-2 text-left">Activo</th><th className="p-2 text-left">Entrada → salida</th><th className="p-2 text-right">P. entrada</th><th className="p-2 text-right">Invertido</th><th className="p-2 text-right">Máx. ganancia</th><th className="p-2 text-right">Máx. caída</th><th className="p-2 text-right">Resultado bruto</th><th className="p-2 text-right">Impuesto</th><th className="p-2 text-right">Comisiones</th><th className="p-2 text-right">Resultado neto</th><th className="p-2 text-left">Tratamiento fiscal</th></tr></thead><tbody>{positions.map(position => <tr key={position.id} className={`border-t border-slate-800 ${selectedAssetId === position.assetId ? 'bg-white/5' : ''}`} onClick={() => setSelectedAssetId(current => current === position.assetId ? null : position.assetId)}><td className="cursor-pointer p-2"><b>{position.ticker}</b><div className="max-w-[240px] truncate text-[9px] text-slate-500">{position.name}</div></td><td className="p-2 font-mono">{position.entryDate} → {position.exitDate ?? 'ABIERTA'}</td><td className="p-2 text-right">{position.entryPriceEur == null ? 'N/D' : `${position.entryPriceEur.toFixed(4)} €`}</td><td className="p-2 text-right">{position.totalBoughtEur.toFixed(2)} €</td><td className="p-2 text-right font-bold text-emerald-300">+{position.mfePct.toFixed(2)}%</td><td className="p-2 text-right font-bold text-rose-300">{position.maePct.toFixed(2)}%</td><td className={`p-2 text-right ${position.finalGrossPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{position.finalGrossProfitEur >= 0 ? '+' : ''}{position.finalGrossProfitEur.toFixed(2)} € · {position.finalGrossPct >= 0 ? '+' : ''}{position.finalGrossPct.toFixed(2)}%</td><td className="p-2 text-right">-{position.estimatedTaxEur.toFixed(2)} €</td><td className="p-2 text-right">-{position.totalFeesEur.toFixed(2)} €</td><td className={`p-2 text-right font-bold ${position.finalNetPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{position.finalNetProfitEur >= 0 ? '+' : ''}{position.finalNetProfitEur.toFixed(2)} € · {position.finalNetPct >= 0 ? '+' : ''}{position.finalNetPct.toFixed(2)}%</td><td className="p-2 text-slate-400">{position.taxLabel}</td></tr>)}</tbody></table></div>
      </div>}

      <div className="rounded-xl border border-slate-800"><div className="flex items-center justify-between gap-2 p-3"><div><b className="text-xs text-white">Decisiones y señales cronológicas</b><div className="text-[9px] text-slate-500">Incluye lo que el motor pensó en cada fecha, aunque no hubiese operación. Las posiciones iniciales aparecen como estado de partida, no como recomendación.</div></div><button type="button" onClick={() => setShowAllSignals(value => !value)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-[10px] text-slate-300">{showAllSignals ? 'Solo movimientos' : 'Ver también MANTENER / NO COMPRAR'}</button></div><div className="max-h-[420px] overflow-auto border-t border-slate-800"><table className="w-full min-w-[1040px] text-[10px]"><thead className="sticky top-0 bg-slate-950 text-slate-500"><tr><th className="p-2 text-left">Fecha señal</th><th className="p-2 text-left">Acción</th><th className="p-2 text-left">Activo</th><th className="p-2 text-right">Importe recomendado</th><th className="p-2 text-right">Peso actual → objetivo</th><th className="p-2 text-left">Ejecución</th><th className="p-2 text-left">Motivo</th></tr></thead><tbody>{visibleSignals.map(signal => <tr key={signal.id} className="border-t border-slate-800"><td className="p-2 font-mono">{signal.signalDate}</td><td className={`p-2 font-bold ${signal.action === 'BUY' || signal.action === 'ADD' ? 'text-emerald-200' : signal.action === 'REDUCE' || signal.action === 'EXIT' ? 'text-rose-200' : signal.action === 'AVOID' ? 'text-amber-200' : 'text-slate-300'}`}>{actionLabel(signal.action)}</td><td className="p-2"><b>{signal.ticker}</b><div className="max-w-[250px] truncate text-[9px] text-slate-500">{catalogueLabel(signal.assetId, signal.ticker)}</div></td><td className="p-2 text-right">{signal.recommendedAmountEur.toFixed(2)} €</td><td className="p-2 text-right">{(signal.currentWeight * 100).toFixed(1)}% → {(signal.targetWeight * 100).toFixed(1)}%</td><td className="p-2">{signal.executed ? `Sí · ${signal.executionDate ?? ''}` : 'No'}</td><td className="p-2 text-slate-400">{(signal.action==='BUY'||signal.action==='ADD')&&<CoreAllocationOrigin reason={signal.reason} timing={signal.timingState}/>} {rotationCounterfactualDisplayReason(signal.reason)}</td></tr>)}</tbody></table></div></div>

      <div className="overflow-x-auto rounded-xl border border-slate-800"><div className="p-3"><b className="text-xs text-white">Operaciones realmente ejecutadas / estado inicial</b><div className="text-[9px] text-slate-500">Las asignaciones iniciales tienen comisión 0 porque son la condición de partida. Las operaciones posteriores sí usan la ejecución, comisiones y fiscalidad normales del replay.</div></div><table className="w-full min-w-[1260px] border-t border-slate-800 text-[10px]"><thead className="bg-slate-950 text-slate-500"><tr><th className="p-2 text-left">Ejecución</th><th className="p-2 text-left">Acción</th><th className="p-2 text-left">Activo</th><th className="p-2 text-right">Importe</th><th className="p-2 text-right">Unidades</th><th className="p-2 text-right">Precio</th><th className="p-2 text-right">Diferencia fiscal antes del diferimiento</th><th className="p-2 text-right">Impuesto</th><th className="p-2 text-right">Traspaso diferido</th><th className="p-2 text-left">Motivo</th></tr></thead><tbody>{executions.map(operation => <tr key={operation.id} className="border-t border-slate-800"><td className="p-2 font-mono text-slate-300">{operation.executionDate}</td><td className={`p-2 font-bold ${operation.action === 'BUY' || operation.action === 'ADD' ? 'text-emerald-200' : 'text-rose-200'}`}>{operation.id.endsWith('_INITIAL') ? 'INICIAL' : actionLabel(operation.action)}</td><td className="p-2"><b>{operation.ticker}</b><div className="max-w-[260px] truncate text-[9px] text-slate-500">{catalogueLabel(operation.assetId, operation.ticker)}</div></td><td className="p-2 text-right">{operation.notionalEur.toFixed(2)} €</td><td className="p-2 text-right font-mono">{operation.unitsDelta >= 0 ? '+' : ''}{operation.unitsDelta.toFixed(6)}</td><td className="p-2 text-right">{operation.executionPriceEur == null ? 'N/D' : `${operation.executionPriceEur.toFixed(4)} €`}</td><td className={`p-2 text-right ${operation.realizedGainEur >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{operation.realizedGainEur >= 0 ? '+' : ''}{operation.realizedGainEur.toFixed(2)} €</td><td className="p-2 text-right">{operation.estimatedTaxEur.toFixed(2)} €</td><td className="p-2 text-right">{operation.taxDeferredTransferEur.toFixed(2)} €</td><td className="p-2 text-slate-400">{rotationCounterfactualDisplayReason(operation.reason)}</td></tr>)}</tbody></table></div>
    </div>}
  </section>;
};
