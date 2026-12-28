/** NAV68 research only: bind claim to fresh canonical formatter batch and permit
 * a controlled same-day snapshot transition without discarding row history.
 * Nothing here is an authorization attestation, Firestore adapter or live sender. */
import type {TelegramEventBatch} from '../server/telegramNotifier';
import {claim,initialize,makeResearchBatch,settle,type Scope,type Gate,type Ledger,type ResearchBatch,type ResearchReceipt} from './portfolioAlertClaimProtocolResearch';
const deny=(reason:string)=>({allowed:false as const,reason});
// Compare fields explicitly and rederive every digest from the current input.
// A naked ResearchBatch from an earlier scope or altered row hash is not a trusted capability.
function bind(scope:Scope,kind:ResearchBatch['kind'],formatted:TelegramEventBatch,proposed:ResearchBatch){
 try{const actual=makeResearchBatch(scope,kind,formatted);return actual.kind===proposed.kind&&actual.batchDigest===proposed.batchDigest&&actual.rowDigests.length===proposed.rowDigests.length&&actual.rowDigests.every((x,i)=>x===proposed.rowDigests[i])?actual:null}catch{return null}
}
export function claimBound(ledger:Ledger|null,scope:Scope,gate:Gate,kind:ResearchBatch['kind'],formatted:TelegramEventBatch,proposed:ResearchBatch,claimId:string){const actual=bind(scope,kind,formatted,proposed);return actual?claim(ledger,scope,gate,actual,claimId):deny('BATCH_SCOPE_OR_CONTENT_NOT_BOUND')}
export function settleBound(ledger:Ledger,scope:Scope,kind:ResearchBatch['kind'],formatted:TelegramEventBatch,proposed:ResearchBatch,claimId:string,receipt:ResearchReceipt){const actual=bind(scope,kind,formatted,proposed);return actual?settle(ledger,scope,actual,claimId,receipt):deny('BATCH_SCOPE_OR_CONTENT_NOT_BOUND')}
/** An explicit research attestation on the *next* source is required. This is
 * not the older fresh-day/empty-ledger attestation. Existing evidence survives.
 * No rollover across Madrid day, consent, recipient or account. Old-day claims
 * are never silently put into a new ledger. */
export function advanceSameDayScope(ledger:Ledger|null,next:Scope,gate:Gate,evidence:{priorSnapshotDigest:string;currentSnapshotVerified:boolean;marketDateVerified:boolean;allSendersPausedOrCASBound:boolean}){
 if(!ledger||ledger.schema!=='NAV66_RESEARCH_ONLY'||!Number.isSafeInteger(ledger.revision)||ledger.revision<0)return deny('LEGACY_OR_UNKNOWN_DAY');
 // Reuse the base scope/gate validation, not the creation of a new day.
 if(!initialize(next,{...gate,legacyDayHasNoDeliveryEvidence:true}))return deny('AUTHORIZATION_NOT_CONFIRMED');
 const prev=ledger.scope;if(prev.ownerDigest!==next.ownerDigest||prev.recipientDigest!==next.recipientDigest||prev.consentDigest!==next.consentDigest||prev.localDate!==next.localDate)return deny('DAY_OR_AUTHORITY_CHANGED');
 if(!evidence.currentSnapshotVerified||!evidence.marketDateVerified||!evidence.allSendersPausedOrCASBound||evidence.priorSnapshotDigest!==prev.snapshotDigest)return deny('SOURCE_TRANSITION_UNATTESTED');
 if(next.marketDate<prev.marketDate)return deny('MARKET_DATE_REGRESSION');
 if(next.marketDate===prev.marketDate&&next.snapshotDigest===prev.snapshotDigest)return deny('NO_CONTEXT_CHANGE');
 if(Object.values(ledger.rows).some(r=>r.state!=='CONFIRMED'&&r.state!=='REJECTED_EXPLICIT'))return deny('UNRESOLVED_PRIOR_CLAIM');
 return {allowed:true as const,expectedRevision:ledger.revision,next:{...ledger,revision:ledger.revision+1,scope:{...next},rows:structuredClone(ledger.rows)}};
}
