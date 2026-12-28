import { replayChronologyError } from './replayChronologyDiagnostic';
/** Schedule an already validated same-date replay batch without mutating the
 * portfolio into the future. This is NOT an asynchronous execution policy:
 * a new decision before completion fails closed, exactly as NAV95 required. */
type PendingBatch={decisionDate:string;executionDate:string;execute:()=>void};
export function createReplaySynchronizedBatchQueue(){
 let pending:PendingBatch|null=null;
 return {
  stage(batch:PendingBatch){
   if(pending||batch.executionDate<=batch.decisionDate)throw Error('REPLAY_EXECUTION_DECISION_OVERLAP');
   pending=batch;
  },
  flushThrough(chronologicalDate:string){
   if(!pending)return;
   if(pending.executionDate>chronologicalDate)throw replayChronologyError('REPLAY_EXECUTION_DECISION_OVERLAP',pending.decisionDate,pending.executionDate,chronologicalDate);
   const batch=pending;
   batch.execute();
   pending=null;
  }
 };
}
