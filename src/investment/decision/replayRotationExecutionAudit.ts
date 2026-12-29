/** Evidence only: actual planner identities and simulated execution outcomes.
 * No inferred pairs, real broker settlement, ownership of cash, or policy. */
import type { DynamicReplaySignal } from './dynamicHistoricalReplayCore';

export interface RotationAuditFill {
  assetId: string;
  signalId: string | null;
  action: 'BUY'|'ADD'|'REDUCE'|'EXIT'|null;
  status: 'NO_SIGNAL'|'NOT_EXECUTED'|'EXECUTED';
  executionDate: string | null;
  notionalEur: number | null;
}
export type RotationPreflight = 'NO_COMMON_BATCH'|'NOT_REACHED'|'BLOCKED'|'PASSED';
export interface ReplayRotationGroupAudit {
  destinationAssetId: string;
  sources: RotationAuditFill[];
  destination: RotationAuditFill;
  mode: 'SINGLE_SOURCE'|'SHARED_DESTINATION';
  preflight: RotationPreflight;
  execution: 'NO_EXECUTION'|'ALL_EXECUTED'|'PARTIAL_EXECUTION';
}
export interface ReplayRotationDecisionAudit {
  decisionDate: string;
  decisionAsOfDate: string;
  commonExecutionDate: string|null;
  groups: ReplayRotationGroupAudit[];
}
export interface ReplayRotationExecutionAudit {
  schema: 'ACTUAL_ROTATION_EXECUTION_V1';
  decisions: ReplayRotationDecisionAudit[];
}
type Member = {assetId:string; signal:DynamicReplaySignal|null};
type PendingGroup = {destinationAssetId:string; sources:Member[]; destination:Member; preflight:RotationPreflight};
type PendingDecision = Omit<ReplayRotationDecisionAudit,'groups'>&{groups:PendingGroup[]};
type Planned = {rotationPairAssetId?:string|null; signal:DynamicReplaySignal};

const fill = ({assetId,signal}:Member):RotationAuditFill => {
  const action = signal?.action;
  return {assetId, signalId:signal?.id??null,
    action:action==='BUY'||action==='ADD'||action==='REDUCE'||action==='EXIT'?action:null,
    status:!signal?'NO_SIGNAL':signal.executed?'EXECUTED':'NOT_EXECUTED',
    executionDate:signal?.executed?signal.executionDate:null,
    notionalEur:signal?.executed?signal.notionalEur:null};
};
export function createReplayRotationExecutionAudit() {
  const pending:PendingDecision[]=[];
  return {
    /** Consume identities before the execution callback can mutate any signals.
     * Retain references solely to observe actual final execution fields. */
    plan(decisionDate:string,decisionAsOfDate:string,commonExecutionDate:string|null,
      groups:ReadonlyMap<string,readonly string[]>,tradePlans:readonly Planned[]) {
      const row:PendingDecision={decisionDate,decisionAsOfDate,commonExecutionDate,groups:[...groups]
        .sort(([a],[b])=>a.localeCompare(b)).map(([destinationAssetId,sourceIds])=>({
          destinationAssetId,
          sources:[...sourceIds].sort().map(assetId=>({assetId,signal:tradePlans.find(p=>p.signal.assetId===assetId
            &&p.rotationPairAssetId===destinationAssetId&&(p.signal.action==='EXIT'||p.signal.action==='REDUCE'))?.signal??null})),
          destination:{assetId:destinationAssetId,signal:tradePlans.find(p=>p.signal.assetId===destinationAssetId
            &&(p.signal.action==='BUY'||p.signal.action==='ADD'))?.signal??null},
          preflight:commonExecutionDate?'NOT_REACHED':'NO_COMMON_BATCH'}))};
      pending.push(row);
      return {
        preflight(destinationAssetId:string,passed:boolean){
          const group=row.groups.find(g=>g.destinationAssetId===destinationAssetId);
          if(group) group.preflight=passed?'PASSED':'BLOCKED';
        }
      };
    },
    finish():ReplayRotationExecutionAudit{
      return {schema:'ACTUAL_ROTATION_EXECUTION_V1',decisions:pending.map(row=>({
        decisionDate:row.decisionDate,decisionAsOfDate:row.decisionAsOfDate,commonExecutionDate:row.commonExecutionDate,
        groups:row.groups.map(g=>{
          const sources=g.sources.map(fill),destination=fill(g.destination),members=[...sources,destination];
          const executed=members.filter(m=>m.status==='EXECUTED').length;
          return {destinationAssetId:g.destinationAssetId,sources,destination,mode:sources.length>1?'SHARED_DESTINATION':'SINGLE_SOURCE',
            preflight:g.preflight,execution:executed===0?'NO_EXECUTION':executed===members.length?'ALL_EXECUTED':'PARTIAL_EXECUTION'};
        })
      }))};
    }
  };
}
