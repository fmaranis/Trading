import {readReplayRotationExecutionReport,type RotationEvidence} from './replayRotationExecutionReport';
import type {ReplayCoreSelectionBinding} from './replayCoreSelectionAudit';
import type {RotationCounterfactualAudit,RotationCounterfactualHorizon,RotationCounterfactualOutcome} from './rotationCounterfactualAudit';

const VERSION='[ROTATION_CF_V2]';
const SCOPE=/Rotación competitiva persistente 1:1/i;
const MARKERS=/\s*\[ROTATION_CF_V[12]\]/g;
const HORIZONS=['S5','S20','S60','END'] as const;
type Signal=RotationEvidence['signals'][number]&{reason?:unknown;ticker?:unknown;feeEur?:unknown;estimatedTaxEur?:unknown;taxDeferredTransferEur?:unknown;notionalEur?:unknown};
type Fill=RotationEvidence['executions'][number]&{reason?:unknown;ticker?:unknown;feeEur?:unknown;estimatedTaxEur?:unknown;taxDeferredTransferEur?:unknown};
export type ProxyStatus='OBSERVED_PROXY'|'NO_VALID_TRACE'|'NO_LINKED_GROUP'|'SHARED_DESTINATION'|'INCOMPLETE_EXECUTION'|'UNSUPPORTED_FISCAL_SCOPE'|'MISSING_COMPARABLE_QUOTES'|'INVALID_COSTS'|'NO_VALID_ANNOTATION';
export interface RotationProxyRow {
  id:string;signalDate:string;executionDate:string|null;incumbent:string;challenger:string|null;status:ProxyStatus;
  proxy:RotationCounterfactualAudit|null;buyFeeEur:number|null;
}
const obj=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const num=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
const money=(x:unknown):x is number=>num(x)&&x>=0;
const day=(x:unknown):x is string=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const str=(x:unknown):x is string=>typeof x==='string'&&x.length>0;
const ret=(x:unknown):x is number=>num(x)&&x>=-100;
const diff=(a:number,b:number,x:unknown)=>num(x)&&Math.abs(a-b-x)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
const nullOutcome=(o:Record<string,unknown>)=>['date','incumbentPct','challengerPct','corePct','challengerVsIncumbentPp','coreVsIncumbentPp'].every(k=>o[k]===null);
function marker(reason:unknown):Record<string,unknown>|null{
 if(typeof reason!=='string'||reason.length>40000||[...reason.matchAll(MARKERS)].length!==1)return null;
 const ix=reason.indexOf(VERSION);
 if(ix<0)return null;
 try{const x=JSON.parse(reason.slice(ix+VERSION.length));return obj(x)&&x.version===2?x:null;}catch{return null;}
}
/** Presentation only. Preserve bytes of the archived/exported reason. Legacy
 * and new JSON suffixes are hidden only if the suffix is syntactically a
 * single recognized diagnostic; malformed text stays untouched. */
export function rotationCounterfactualDisplayReason(reason:string):string{
 if(typeof reason!=='string')return 'N/D';
 const matches=[...reason.matchAll(MARKERS)];
 if(matches.length!==1)return reason;
 const m=matches[0],ix=m.index!;
 try{const x=JSON.parse(reason.slice(ix+m[0].length));if(obj(x)&&x.version===(m[0].includes('V2')?2:1))return reason.slice(0,ix);}
 catch{/* Preserve malformed original. */}
 return reason;
}
function sameFill(s:Signal,x:Fill|undefined){
 return !!x&&s.ticker===x.ticker&&s.reason===x.reason&&s.notionalEur===x.notionalEur&&s.feeEur===x.feeEur&&s.estimatedTaxEur===x.estimatedTaxEur&&s.taxDeferredTransferEur===x.taxDeferredTransferEur;
}
function horizons(a:Record<string,unknown>,start:string,end:string,observable:boolean):boolean{
 if(!obj(a.horizons)||Object.keys(a.horizons).length!==4)return false;
 const seen:RotationCounterfactualOutcome[]=[];
 let gap=false;
 for(const h of HORIZONS){
   const o=a.horizons[h];
   if(!obj(o))return false;
   if(nullOutcome(o)){if(h!=='END')gap=true;else if(observable)return false;continue;}
   if(!observable||!day(o.date)||o.date<=start||o.date>end||!ret(o.incumbentPct)||!ret(o.challengerPct)||!diff(o.challengerPct,o.incumbentPct,o.challengerVsIncumbentPp))return false;
   if(o.corePct===null){if(o.coreVsIncumbentPp!==null)return false;}
   else if(!str(a.coreAssetId)||!str(a.coreTicker)||!ret(o.corePct)||!diff(o.corePct,o.incumbentPct,o.coreVsIncumbentPp))return false;
   if(h!=='END'&&gap)return false;
   const prior=seen.at(-1);
   if(prior?.date&&(o.date<prior.date||(o.date===prior.date&&(h!=='END'||Object.keys(prior).some(k=>prior[k as keyof RotationCounterfactualOutcome]!==o[k])))))return false;
   seen.push(o as unknown as RotationCounterfactualOutcome);
 }
 return !observable||seen.length>0;
}
/** Consistency of saved proxy against actual simulated links and ledger.
 * Price histories aren't part of this carrier; this does NOT recompute or
 * independently attest the saved prices/returns. No use in the engine. */
export function readRotationCounterfactualRows(report:unknown,binding:ReplayCoreSelectionBinding,evidence:RotationEvidence):{traceValid:boolean;rows:RotationProxyRow[]}{
 const trace=readReplayRotationExecutionReport(report,binding,evidence);
 const groups=trace?.entries.flatMap(d=>d.groups)??[];
 const rows:RotationProxyRow[]=[];
 for(const raw of evidence.signals){
   if(!raw||typeof raw!=='object')continue;
   const s:Signal=raw;
   if(s.action!=='EXIT'||!s.executed||typeof s.reason!=='string'||!SCOPE.test(rotationCounterfactualDisplayReason(s.reason)))continue;
   const row:RotationProxyRow={id:s.id,signalDate:s.signalDate,executionDate:s.executionDate,incumbent:str(s.ticker)?s.ticker:s.assetId,challenger:null,status:'NO_VALID_TRACE',proxy:null,buyFeeEur:null};
   rows.push(row);
   if(!trace)continue;
   const group=groups.find(g=>g.sources.some(m=>m.signalId===s.id));
   if(!group){row.status='NO_LINKED_GROUP';continue;}
   if(group.mode!=='SINGLE_SOURCE'){row.status='SHARED_DESTINATION';continue;}
   if(group.execution!=='ALL_EXECUTED'||group.preflight!=='PASSED'){row.status='INCOMPLETE_EXECUTION';continue;}
   row.status='NO_VALID_ANNOTATION';
   const buy=evidence.signals.find(m=>m.id===group.destination.signalId) as Signal|undefined;
   const saleFill=evidence.executions.find(m=>m.id===s.id) as Fill|undefined;
   const buyFill=evidence.executions.find(m=>m.id===buy?.id) as Fill|undefined;
   if(!buy||!saleFill||!buyFill||!sameFill(s,saleFill)||!sameFill(buy,buyFill)||!day(s.executionDate))continue;
   row.challenger=str(buy.ticker)?buy.ticker:buy.assetId;
   const a=marker(s.reason);
   if(!a||a.saleSignalId!==s.id||a.signalDate!==s.signalDate||a.executionDate!==s.executionDate||
      a.incumbentAssetId!==s.assetId||a.incumbentTicker!==s.ticker||a.challengerSignalId!==buy.id||
      a.challengerAssetId!==buy.assetId||a.challengerTicker!==buy.ticker||
      a.saleGrossEur!==saleFill.notionalEur||a.saleFeeEur!==saleFill.feeEur||a.saleTaxEur!==saleFill.estimatedTaxEur)continue;
   const costs=money(saleFill.feeEur)&&money(saleFill.estimatedTaxEur)&&money(buyFill.feeEur)&&num(saleFill.notionalEur)&&saleFill.notionalEur>0&&saleFill.notionalEur-saleFill.feeEur-saleFill.estimatedTaxEur>0&&saleFill.notionalEur-saleFill.feeEur-saleFill.estimatedTaxEur>=buyFill.feeEur;
   if(!costs){if(a.status==='INVALID_COSTS'&&horizons(a,s.executionDate,binding.endDate,false))row.status='INVALID_COSTS';continue;}
   if(!money(saleFill.taxDeferredTransferEur)||!money(buyFill.taxDeferredTransferEur))continue;
   if(saleFill.taxDeferredTransferEur!==0||buyFill.taxDeferredTransferEur!==0){if(a.status==='UNSUPPORTED_FISCAL_SCOPE'&&horizons(a,s.executionDate,binding.endDate,false))row.status='UNSUPPORTED_FISCAL_SCOPE';continue;}
   if(a.status==='MISSING_COMPARABLE_QUOTES'&&horizons(a,s.executionDate,binding.endDate,false)){row.status='MISSING_COMPARABLE_QUOTES';continue;}
   if(a.status!=='OBSERVED_PROXY'||!['REAL','STATIC_REFERENCE','SYNTHETIC'].includes(String(a.evidence))||
      !((a.coreAssetId===null&&a.coreTicker===null)||(str(a.coreAssetId)&&str(a.coreTicker)))||
      !horizons(a,s.executionDate,binding.endDate,true))continue;
   row.status='OBSERVED_PROXY';row.proxy=a as unknown as RotationCounterfactualAudit;row.buyFeeEur=buyFill.feeEur as number;
 }
 return {traceValid:!!trace,rows};
}
export const rotationProxyHorizons:readonly RotationCounterfactualHorizon[]=HORIZONS;
