import type { ReplayRotationExecutionAudit, ReplayRotationDecisionAudit } from './replayRotationExecutionAudit';
import type { ReplayCoreSelectionBinding } from './replayCoreSelectionAudit';

export interface ReplayRotationExecutionReport extends ReplayCoreSelectionBinding {
  version: 'ACTUAL_ROTATION_EXECUTION_V1';
  authority: 'REPLAY_DIAGNOSTIC_ONLY';
  entries: ReplayRotationDecisionAudit[];
  groupCount:number;
  memberCount:number;
}
type SignalEvidence = {id:string;assetId:string;action:string;signalDate:string;executionDate:string|null;executed:boolean};
type ExecutionEvidence = {id:string;assetId:string;action:string;signalDate:string;executionDate:string;notionalEur:number};
export interface RotationEvidence { signals: readonly SignalEvidence[]; executions:readonly ExecutionEvidence[] }
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=(x:unknown):x is string=>typeof x==='string'&&x.length>0;
const date=(x:unknown):x is string=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const num=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x);
const distinct=<T extends {id:string}>(rows:readonly T[])=>{const out=new Map<string,T>();for(const row of rows){if(!row||!str(row.id)||out.has(row.id))return null;out.set(row.id,row);}return out;};

/** Missing/malformed legacy evidence is N/D. Never reconstruct links from date,
 * position holdings, reason text, or transfer amount. This is integrity of the
 * supplied trace vs stored signals/executions, not an external attestation. */
export function readReplayRotationExecutionReport(raw:unknown,b:ReplayCoreSelectionBinding,e:RotationEvidence):ReplayRotationExecutionReport|null{
 if(!obj(raw)||raw.version!=='ACTUAL_ROTATION_EXECUTION_V1'||raw.authority!=='REPLAY_DIAGNOSTIC_ONLY'||
   !date(b.startDate)||!date(b.endDate)||b.startDate>=b.endDate||!['DAILY','WEEKLY','MONTHLY','QUARTERLY'].includes(b.frequency)||
   !num(b.initialCapitalEur)||b.initialCapitalEur<=0||!Number.isSafeInteger(b.decisionCount)||b.decisionCount<1||
   raw.startDate!==b.startDate||raw.endDate!==b.endDate||raw.frequency!==b.frequency||raw.initialCapitalEur!==b.initialCapitalEur||
   raw.decisionCount!==b.decisionCount||!Array.isArray(raw.entries)||raw.entries.length!==b.decisionCount||
   !Array.isArray(e.signals)||!Array.isArray(e.executions))return null;
 const signals=distinct(e.signals),executions=distinct(e.executions);
 if(!signals||!executions)return null;
 let prev='',groupCount=0,memberCount=0;const signalIds=new Set<string>();
 const materialKeys=new Set(e.signals.filter(s=>!('isInitialAllocation' in s&&s.isInitialAllocation===true)&&['BUY','ADD','EXIT','REDUCE'].includes(s.action)).map(s=>JSON.stringify([s.signalDate,s.assetId,s.action==='BUY'||s.action==='ADD'?'BUY':'SALE'])));
 for(const row of raw.entries){
   if(!obj(row)||!date(row.decisionDate)||row.decisionDate<b.startDate||row.decisionDate>=b.endDate||row.decisionDate<=prev||
     !date(row.decisionAsOfDate)||row.decisionAsOfDate>row.decisionDate||
     !(row.commonExecutionDate===null||(date(row.commonExecutionDate)&&row.commonExecutionDate>row.decisionDate&&row.commonExecutionDate<=b.endDate))||
     !Array.isArray(row.groups))return null;
   prev=row.decisionDate;
   const dests=new Set<string>(),sources=new Set<string>();
   for(const g of row.groups){
     if(!obj(g)||!str(g.destinationAssetId)||dests.has(g.destinationAssetId)||!Array.isArray(g.sources)||g.sources.length<1||
       !obj(g.destination)||g.destination.assetId!==g.destinationAssetId||
       g.mode!==(g.sources.length>1?'SHARED_DESTINATION':'SINGLE_SOURCE')||
       !['NO_COMMON_BATCH','NOT_REACHED','BLOCKED','PASSED'].includes(String(g.preflight))||
       (row.commonExecutionDate===null)!==(g.preflight==='NO_COMMON_BATCH'))return null;
     dests.add(g.destinationAssetId);groupCount++;memberCount+=g.sources.length+1;
     let filled=0;
     for(const [member,isSource] of [...g.sources.map(x=>[x,true] as const),[g.destination,false] as const]){
       if(!obj(member)||!str(member.assetId))return null;
       if(isSource){if(sources.has(member.assetId)||member.assetId===g.destinationAssetId)return null;sources.add(member.assetId);}
       if(member.status==='NO_SIGNAL'){
         if(member.signalId!==null||member.action!==null||member.executionDate!==null||member.notionalEur!==null||
           materialKeys.has(JSON.stringify([row.decisionDate,member.assetId,isSource?'SALE':'BUY'])))return null;
         continue;
       }
       if(!str(member.signalId)||signalIds.has(member.signalId)||!['EXECUTED','NOT_EXECUTED'].includes(String(member.status))||
         !(isSource?['EXIT','REDUCE']:['BUY','ADD']).includes(String(member.action)))return null;
       signalIds.add(member.signalId);
       const s=signals.get(member.signalId),x=executions.get(member.signalId);
       if(!s||s.assetId!==member.assetId||s.action!==member.action||s.signalDate!==row.decisionDate||
          s.executed!==(member.status==='EXECUTED'))return null;
       if(member.status==='EXECUTED'){
         if(!x||!date(member.executionDate)||member.executionDate!==row.commonExecutionDate||member.executionDate!==s.executionDate||
           x.executionDate!==member.executionDate||x.signalDate!==row.decisionDate||x.assetId!==member.assetId||x.action!==member.action||
           !num(member.notionalEur)||member.notionalEur<=0||x.notionalEur!==member.notionalEur)return null;
         // Full saved signals retain the engine notional despite the lightweight UI type.
         if(!obj(s)||!num(s.notionalEur)||s.notionalEur!==member.notionalEur)return null;
         filled++;
       }else if(x||s.executionDate!==null||member.executionDate!==null||member.notionalEur!==null)return null;
     }
     const outcome=filled===0?'NO_EXECUTION':filled===g.sources.length+1?'ALL_EXECUTED':'PARTIAL_EXECUTION';
     if(g.execution!==outcome||((g.preflight==='BLOCKED'||g.preflight==='NO_COMMON_BATCH')&&filled!==0)||
       (g.mode==='SHARED_DESTINATION'&&(g.preflight==='NOT_REACHED'||(g.preflight==='PASSED'&&outcome!=='ALL_EXECUTED'))))return null;
   }
 }
 if(raw.groupCount!==groupCount||raw.memberCount!==memberCount)return null;
 return raw as unknown as ReplayRotationExecutionReport;
}
export function buildReplayRotationExecutionReport(audit:ReplayRotationExecutionAudit|undefined,b:ReplayCoreSelectionBinding,e:RotationEvidence):ReplayRotationExecutionReport|null{
 if(audit?.schema!=='ACTUAL_ROTATION_EXECUTION_V1')return null;
 const groups=audit.decisions.flatMap(d=>d.groups);
 return readReplayRotationExecutionReport({...b,version:audit.schema,authority:'REPLAY_DIAGNOSTIC_ONLY',entries:audit.decisions,groupCount:groups.length,memberCount:groups.reduce((n,g)=>n+g.sources.length+1,0)},b,e);
}
