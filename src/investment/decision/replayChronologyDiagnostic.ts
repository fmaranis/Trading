/** A small date-only diagnostic envelope survives the worker's existing string
 * transport. No tickers, quotes, units, cash, account data or policy changes. */
export type ReplayChronologyCode='REPLAY_EXECUTION_BATCH_DATE_MISMATCH'|'REPLAY_EXECUTION_DECISION_OVERLAP';
export interface ReplayChronologyDiagnostic {code:ReplayChronologyCode;decisionDate:string;batchDate:string;conflictDate:string}
const known=(s:string):s is ReplayChronologyCode=>s==='REPLAY_EXECUTION_BATCH_DATE_MISMATCH'||s==='REPLAY_EXECUTION_DECISION_OVERLAP';
function validDate(s:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
}
export function readReplayChronologyDiagnostic(message:string):ReplayChronologyDiagnostic|null{
 const parts=message.split(':');if(parts.length!==4||!known(parts[0])||!parts.slice(1).every(validDate))return null;
 const [code,decisionDate,batchDate,conflictDate]=parts;
 if(!(decisionDate<batchDate))return null;
 if(code==='REPLAY_EXECUTION_BATCH_DATE_MISMATCH'?!(batchDate<conflictDate):!(decisionDate<conflictDate&&conflictDate<batchDate))return null;
 return {code:code as ReplayChronologyCode,decisionDate,batchDate,conflictDate};
}
export function replayChronologyError(code:ReplayChronologyCode,decisionDate:string,batchDate:string,conflictDate:string){
 const message=[code,decisionDate,batchDate,conflictDate].join(':');
 return new Error(readReplayChronologyDiagnostic(message)?message:code);
}
export function replayChronologyCode(message:string):ReplayChronologyCode|null{
 const prefix=message.split(':',1)[0];return known(prefix)?prefix:null;
}
