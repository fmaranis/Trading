import type { MultiAssetDataset, MultiAssetDatasetItem } from '../portfolioBacktesting/types';
import type { AssetUniverseItem } from './assetUniverse';
import { brokerCommission } from './costAwareExecutionPolicy';
import type { DynamicHistoricalReplayResult, DynamicReplaySignal } from './dynamicHistoricalReplay';
import { buildReplayRotationExecutionReport } from './replayRotationExecutionReport';

export type RotationCounterfactualHorizon = 'S5' | 'S20' | 'S60' | 'END';
export interface RotationCounterfactualOutcome {
  date: string | null;
  incumbentPct: number | null;
  challengerPct: number | null;
  corePct: number | null;
  challengerVsIncumbentPp: number | null;
  coreVsIncumbentPp: number | null;
}
type Evidence = MultiAssetDatasetItem['provenance']['sourceType'];
type AuditStatus = 'OBSERVED_PROXY'|'NO_VALID_TRACE'|'NO_LINKED_GROUP'|'SHARED_DESTINATION'|'INCOMPLETE_EXECUTION'|'UNSUPPORTED_FISCAL_SCOPE'|'MISSING_COMPARABLE_QUOTES'|'INVALID_COSTS';
export interface RotationCounterfactualAudit {
  version: 2;
  status: AuditStatus;
  saleSignalId: string;
  signalDate: string;
  executionDate: string;
  incumbentAssetId: string;
  incumbentTicker: string;
  challengerSignalId: string | null;
  challengerAssetId: string | null;
  challengerTicker: string | null;
  coreAssetId: string | null;
  coreTicker: string | null;
  saleGrossEur: number;
  saleFeeEur: number;
  saleTaxEur: number;
  evidence: Evidence | null;
  horizons: Record<RotationCounterfactualHorizon, RotationCounterfactualOutcome>;
  note: string;
}
const PRIORITY = ['FUND_VANGUARD_GLOBAL','FUND_VANGUARD_ESG_DEVELOPED','EUNL','IWDA','SXR8','VUSA'];
const MARKER = '[ROTATION_CF_V2]';
const baseReason = (s:string) => s.split(/\s*\[ROTATION_CF_V[12]\]/)[0];
const positive = (v:number) => Number.isFinite(v) && v>0;
const validCost = (v:number) => Number.isFinite(v) && v>=0;
const dateOf = (s:string) => s.slice(0,10);
const empty = ():RotationCounterfactualOutcome => ({date:null,incumbentPct:null,challengerPct:null,corePct:null,challengerVsIncumbentPp:null,coreVsIncumbentPp:null});
const emptyHorizons = () => ({S5:empty(),S20:empty(),S60:empty(),END:empty()});
type Bar = MultiAssetDatasetItem['bars'][number];
type Series = { bars: Map<string,Bar>; evidence:Evidence };
function series(dataset:MultiAssetDataset,assetId:string,start:string,end:string):Series|null {
  const candidates=dataset.assets.filter(a=>a.assetId===assetId);
  if(candidates.length!==1)return null;
  const a=candidates[0];
  if(a.currency!=='EUR'||!['REAL','STATIC_REFERENCE','SYNTHETIC'].includes(a.provenance?.sourceType))return null;
  const bars=new Map<string,Bar>(),seen=new Set<string>();
  for(const bar of a.bars){
    const d=dateOf(bar.timestamp);
    if(d<start||d>end)continue;
    if(seen.has(d)||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)return null;
    seen.add(d);
    if(positive(bar.close))bars.set(d,bar);
  }
  // Exact execution-day price only. Never shift a hypothetical entry to a later quote.
  if(!bars.has(start)||!positive(bars.get(start)!.open))return null;
  return {bars,evidence:a.provenance.sourceType};
}
function coreFor(dataset:MultiAssetDataset,catalog:AssetUniverseItem[],start:string,end:string,evidence:Evidence) {
  const eligible=catalog.filter(i=>i.category==='GLOBAL_EQUITY'&&!i.assetId.startsWith('EQ_'));
  const sorted=[...new Set([...PRIORITY,...eligible.map(i=>i.assetId).sort()])];
  for(const id of sorted){
    const item=catalog.find(i=>i.assetId===id);
    // Choose using execution-day evidence only, not future data quality.
    const entry=item?.currency==='EUR'?series(dataset,id,start,start):null;
    if(item&&entry?.evidence===evidence)return {item,s:series(dataset,id,start,end)};
  }
  return null;
}
function operationalFills(result:DynamicHistoricalReplayResult){
  return result.signals.filter((s):s is DynamicReplaySignal & {executionDate:string}=>s.executed&&s.executionDate!==null&&['BUY','ADD','EXIT','REDUCE'].includes(s.action));
}
/** Annotates replay signals only after the actual executor has finished.
 * No funding provenance, no projected order, no policy or return attribution. */
export function appendRotationCounterfactualAudit(input:{result:DynamicHistoricalReplayResult;dataset:MultiAssetDataset;catalog:AssetUniverseItem[]}):DynamicHistoricalReplayResult {
  const {result,dataset,catalog}=input;
  const b={startDate:result.startDate,endDate:result.endDate,frequency:result.frequency,initialCapitalEur:result.initialCapitalEur,decisionCount:result.decisions};
  const trace=buildReplayRotationExecutionReport(result.rotationExecutionAudit,b,{signals:result.signals,executions:operationalFills(result)});
  const groups=trace?.entries.flatMap(r=>r.groups)??[];
  for(const sale of result.signals){
    // Retain original diagnostic scope: competitive full exits. Text selects
    // eligibility only; it is NEVER evidence of who received the proceeds.
    const reason=baseReason(sale.reason);
    if(!sale.executed||sale.action!=='EXIT'||!sale.executionDate||! /Rotación competitiva persistente 1:1/i.test(reason))continue;
    const g=groups.find(g=>g.sources.some(s=>s.signalId===sale.id));
    const a:RotationCounterfactualAudit={version:2,status:'NO_VALID_TRACE',saleSignalId:sale.id,signalDate:sale.signalDate,executionDate:sale.executionDate,incumbentAssetId:sale.assetId,incumbentTicker:sale.ticker,challengerSignalId:null,challengerAssetId:null,challengerTicker:null,coreAssetId:null,coreTicker:null,saleGrossEur:sale.notionalEur,saleFeeEur:sale.feeEur,saleTaxEur:sale.estimatedTaxEur,evidence:null,horizons:emptyHorizons(),note:'Diagnóstico histórico, no atribución de fondos ni orden. N/D cuando falta evidencia.'};
    const save=()=>{sale.reason=reason+' '+MARKER+JSON.stringify(a);};
    if(!trace){save();continue;}
    if(!g){a.status='NO_LINKED_GROUP';save();continue;}
    if(g.mode!=='SINGLE_SOURCE'){a.status='SHARED_DESTINATION';save();continue;}
    if(g.execution!=='ALL_EXECUTED'||g.preflight!=='PASSED'){a.status='INCOMPLETE_EXECUTION';save();continue;}
    const buy=result.signals.find(s=>s.id===g.destination.signalId);
    if(!buy){a.status='INCOMPLETE_EXECUTION';save();continue;}
    a.challengerSignalId=buy.id;a.challengerAssetId=buy.assetId;a.challengerTicker=buy.ticker;
    const gross=sale.notionalEur,net=gross-sale.feeEur-sale.estimatedTaxEur;
    if(!positive(gross)||!validCost(sale.feeEur)||!validCost(sale.estimatedTaxEur)||!validCost(buy.feeEur)||!positive(net)||net<buy.feeEur){
      a.status='INVALID_COSTS';save();continue;
    }
    // A deferred fund transfer cannot be represented as sale-and-rebuy
    // with an assumed zero tax or with an alternative core's tax treatment.
    if(sale.taxDeferredTransferEur!==0||buy.taxDeferredTransferEur!==0){
      a.status='UNSUPPORTED_FISCAL_SCOPE';save();continue;
    }
    const start=sale.executionDate,end=result.endDate;
    const x=series(dataset,sale.assetId,start,end),y=series(dataset,buy.assetId,start,end);
    if(!x||!y||x.evidence!==y.evidence){a.status='MISSING_COMPARABLE_QUOTES';save();continue;}
    const common=[...x.bars.keys()].filter(d=>y.bars.has(d)).sort();
    if(common.length<2){a.status='MISSING_COMPARABLE_QUOTES';save();continue;}
    const core=coreFor(dataset,catalog,start,end,x.evidence);
    if(core){a.coreAssetId=core.item.assetId;a.coreTicker=core.item.ticker;}
    a.evidence=x.evidence;a.status='OBSERVED_PROXY';
    a.note='Comparación normalizada de la venta observada, no atribución de efectivo ni rentabilidad realizada: KEEP, CHALLENGER y CORE parten de apertura del mismo día (sin imputar deslizamiento); CHALLENGER descuenta venta, impuesto estimado y la comisión íntegra de la compra vinculada como supuesto, no como reparto demostrado; CORE usa comisión hipotética. Sin fiscalidad posterior ni costes de salida al horizonte. S5/20/60 son sesiones comunes posteriores a ejecución; END es el último cierre común observado, no necesariamente fin de simulación. CORE sólo si cotiza en esa misma fecha; no se rellena.';
    for(const [h,n] of [['S5',5],['S20',20],['S60',60],['END',common.length-1]] as const){
      const d=common[n];
      if(!d)continue;
      const keep=(x.bars.get(d)!.close/x.bars.get(start)!.open-1)*100;
      const challenger=((net-buy.feeEur)*y.bars.get(d)!.close/y.bars.get(start)!.open/gross-1)*100;
      const cb=core?.s?.bars.get(d);
      const fee=core?(core.item.instrumentType==='MUTUAL_FUND'?0:brokerCommission(net)):0;
      const corePct=core?.s&&cb&&net>=fee?((net-fee)*cb.close/core.s.bars.get(start)!.open/gross-1)*100:null;
      if(!Number.isFinite(keep)||!Number.isFinite(challenger))continue;
      const safeCore=corePct!==null&&Number.isFinite(corePct)?corePct:null;
      a.horizons[h]={date:d,incumbentPct:keep,challengerPct:challenger,corePct:safeCore,challengerVsIncumbentPp:challenger-keep,coreVsIncumbentPp:safeCore===null?null:safeCore-keep};
    }
    save();
  }
  return result;
}
