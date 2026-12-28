/** NAV66 research-only. No Firestore SDK, Telegram transport, timer, production
 * import, or access to private holdings. This models a prospective CAS contract;
 * it does not activate or authorize retry. */
import {createHash} from 'node:crypto';
import type {TelegramEventBatch} from '../server/telegramNotifier';
const hash=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const isHash=(x:string)=>/^[a-f0-9]{64}$/.test(x);
const date=(x:string)=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
export type Scope={ownerDigest:string;recipientDigest:string;consentDigest:string;localDate:string;marketDate:string;snapshotDigest:string};
export type ResearchBatch={kind:'DAILY'|'SUPPLEMENTARY'|'MANAGEMENT'|'UNAVAILABLE';batchDigest:string;rowDigests:string[]};
export type RowState='CLAIMED'|'CONFIRMED'|'REJECTED_EXPLICIT'|'UNKNOWN';
type Row={state:RowState;batchDigest:string;claimId:string;attempts:number};
export type Ledger={schema:'NAV66_RESEARCH_ONLY';revision:number;scope:Scope;rows:Record<string,Row>};
export type Gate={ownerActive:boolean;privateRecipientVerified:boolean;consentCurrent:boolean;allSendersUseClaimProtocol:boolean;legacyDayHasNoDeliveryEvidence:boolean};
const gateOK=(g:Gate)=>g.ownerActive&&g.privateRecipientVerified&&g.consentCurrent&&g.allSendersUseClaimProtocol;
const scopeOK=(s:Scope)=>[s.ownerDigest,s.recipientDigest,s.consentDigest,s.snapshotDigest].every(isHash)&&date(s.localDate)&&date(s.marketDate)&&s.marketDate<=s.localDate;
const sameScope=(a:Scope,b:Scope)=>a.ownerDigest===b.ownerDigest&&a.recipientDigest===b.recipientDigest&&a.consentDigest===b.consentDigest&&a.localDate===b.localDate&&a.marketDate===b.marketDate&&a.snapshotDigest===b.snapshotDigest;
/** A missing legacy receipt is not evidence that no message was sent. Only an
 * explicitly attested fresh, exclusively claimed day may initialize. */
export function initialize(scope:Scope,gate:Gate):Ledger|null{
 if(!gateOK(gate)||!gate.legacyDayHasNoDeliveryEvidence||!scopeOK(scope))return null;
 return {schema:'NAV66_RESEARCH_ONLY',revision:0,scope:{...scope},rows:{}};
}
export function makeResearchBatch(scope:Scope,kind:ResearchBatch['kind'],batch:TelegramEventBatch):ResearchBatch{
 if(!scopeOK(scope)||!['DAILY','SUPPLEMENTARY','MANAGEMENT','UNAVAILABLE'].includes(kind)||typeof batch.text!=='string'||!batch.text||batch.text.length>4000||!batch.eventKeys.length||batch.eventKeys.length>1000||new Set(batch.eventKeys).size!==batch.eventKeys.length)throw Error('INVALID_BATCH');
 const rowDigests=batch.eventKeys.map(key=>{const parsed=JSON.parse(key);if(!Array.isArray(parsed)||parsed.length!==3||!parsed.every(x=>typeof x==='string')||!parsed[0]||!['ADD','WATCH','REDUCE','EXIT','HOLD','DATA_MISSING','EMPTY','UNAVAILABLE'].includes(parsed[2]))throw Error('INVALID_ROW');return hash([scope.ownerDigest,scope.localDate,key])});
 // Deliberately excludes message kind/market/recipient from row identity: a
 // differently batched aggregate or a daily↔management move must not bypass
 // an uncertain row on the same owner/day. Full batch identity includes content.
 return {kind,batchDigest:hash([scope,kind,batch.text,batch.eventKeys]),rowDigests};
}
const MAX_ATTEMPTS=2;const MAX_ROWS=1000;
type Decision={allowed:false;reason:string}|{allowed:true;expectedRevision:number;next:Ledger};
const deny=(reason:string):Decision=>({allowed:false,reason});
const batchOK=(b:ResearchBatch)=>isHash(b.batchDigest)&&b.rowDigests.length>0&&b.rowDigests.every(isHash)&&new Set(b.rowDigests).size===b.rowDigests.length;
export function claim(ledger:Ledger|null,scope:Scope,gate:Gate,batch:ResearchBatch,claimId:string):Decision{
 if(!gateOK(gate)||!scopeOK(scope))return deny('AUTHORIZATION_NOT_CONFIRMED');
 if(!ledger||ledger.schema!=='NAV66_RESEARCH_ONLY')return deny('LEGACY_OR_UNKNOWN_DAY');
 if(!sameScope(ledger.scope,scope))return deny('CONTEXT_CHANGED');
 if(!batchOK(batch)||!isHash(claimId))return deny('INVALID_CLAIM');
 if(Object.values(ledger.rows).some(r=>r.claimId===claimId))return deny('CLAIM_ID_REUSED');
 if(batch.kind==='UNAVAILABLE'&&Object.values(ledger.rows).some(r=>r.batchDigest!==batch.batchDigest))return deny('NO_GENERIC_NOTICE_AFTER_PRIOR_ATTEMPT');
 const previous=batch.rowDigests.map(id=>ledger.rows[id]);
 if(previous.some(x=>x?.state==='CLAIMED'||x?.state==='UNKNOWN'))return deny('DELIVERY_UNCERTAIN_STOP');
 if(previous.some(x=>x?.state==='CONFIRMED'))return deny('ALREADY_CONFIRMED_OR_OVERLAP');
 // Retry only the exact, explicitly rejected whole batch; a mixed set of new
 // and rejected rows or a reordered/changed payload is not the same attempt.
 const wasRejected=previous.some(Boolean);
 if(wasRejected&&!previous.every(x=>x?.state==='REJECTED_EXPLICIT'&&x.batchDigest===batch.batchDigest&&x.attempts<MAX_ATTEMPTS))return deny('NOT_EXACT_REJECTED_BATCH_OR_BUDGET');
 if(Object.keys(ledger.rows).length+previous.filter(x=>!x).length>MAX_ROWS)return deny('DAY_ROW_BUDGET');
 const rows={...ledger.rows};for(const [i,id] of batch.rowDigests.entries())rows[id]={state:'CLAIMED',batchDigest:batch.batchDigest,claimId,attempts:(previous[i]?.attempts??0)+1};
 return {allowed:true,expectedRevision:ledger.revision,next:{...ledger,revision:ledger.revision+1,rows}};
}
export type ResearchReceipt={state:'CONFIRMED';messageId:number;recipientDigest:string;batchDigest:string}|{state:'REJECTED_EXPLICIT';status:number;providerOkFalse:true;batchDigest:string}|{state:'UNKNOWN';batchDigest:string};
export function settle(ledger:Ledger,scope:Scope,batch:ResearchBatch,claimId:string,receipt:ResearchReceipt):Decision{
 if(!sameScope(ledger.scope,scope)||!batchOK(batch)||receipt.batchDigest!==batch.batchDigest)return deny('CONTEXT_OR_RECEIPT_MISMATCH');
 const found=batch.rowDigests.map(k=>ledger.rows[k]);if(!found.every(r=>r?.state==='CLAIMED'&&r.claimId===claimId&&r.batchDigest===batch.batchDigest)||Object.values(ledger.rows).filter(r=>r.claimId===claimId).length!==found.length)return deny('CLAIM_NOT_CURRENT');
 let state:RowState='UNKNOWN';if(receipt.state==='CONFIRMED'&&receipt.recipientDigest===scope.recipientDigest&&Number.isSafeInteger(receipt.messageId)&&receipt.messageId>0)state='CONFIRMED';
 if(receipt.state==='REJECTED_EXPLICIT'&&receipt.providerOkFalse===true&&Number.isInteger(receipt.status)&&receipt.status>=400&&receipt.status<500&&receipt.status!==408)state='REJECTED_EXPLICIT';
 const rows={...ledger.rows};for(const k of batch.rowDigests)rows[k]={...rows[k],state};return {allowed:true,expectedRevision:ledger.revision,next:{...ledger,revision:ledger.revision+1,rows}};
}
