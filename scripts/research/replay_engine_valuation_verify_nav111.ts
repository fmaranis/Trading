import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readReplayCashBookCapture,type ReplayCashBookCapture} from '../../src/investment/decision/replayCashBookCapture';
import {projectReplayEngineValuationPath,projectReplayCashBooking,type ZeroSeedPrefixProof} from '../../src/investment/decision/replayEngineValuationProjection';
import {projectCashFromBookedAnchor,type ProjectionSettings} from './replay_cash_projection_nav105';
import type {DynamicHistoricalReplayResult} from '../../src/investment/decision/dynamicHistoricalReplay';
import {activeReplayCashContextSnapshot} from '../../src/investment/decision/cashBenchmark';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const strip=(p:DynamicHistoricalReplayResult['equityPath'][number])=>{const {cashEur:_,equityEur:__,cashFlowAdjustedEquityEur:___,...rest}=p;return rest};
export function checkValuationNav111(token:ReplayCashBookCapture,r:DynamicHistoricalReplayResult,settings:ProjectionSettings,id:string,zeroSeedPrefixProof?:ZeroSeedPrefixProof){
 const bookings=readReplayCashBookCapture(token),before=hash(r),bookHash=hash(bookings);
 const p=projectReplayEngineValuationPath({bookings,path:r.equityPath,settings,initialCapitalEur:r.initialCapitalEur,appliedFlowCount:r.appliedExternalCashFlows.length,finalValueEur:r.finalValueEur,zeroSeedPrefixProof});
 assert.equal(hash(r),before);assert.equal(hash(bookings),bookHash);assert.equal(activeReplayCashContextSnapshot(),null);
 if(p.status==='UNAVAILABLE'){
  console.error(JSON.stringify({nav111:id,status:p.status,reason:p.reason,dates:p.dates,delta:p.terminalDeltaEur??null,prefix:p.dates.map(d=>r.equityPath.find(x=>x.date===d))}));
  return;
 }
 let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<.00002,`${id} ${a} vs ${b}`);checks++};
 eq(p.path.map(strip),r.equityPath.map(strip));near(p.path.at(-1)!.equityEur,r.finalValueEur);
 let prev:number|null=null,adjusted=r.initialCapitalEur,peak=0,maxDD=0;
 for(const [i,x] of p.path.entries()){
  const last=bookings.filter(b=>b.date<=x.date).at(-1);
  if(last){near(x.cashEur,projectCashFromBookedAnchor(last,x.date,settings).cashEur);near(projectReplayCashBooking(last,x.date,settings),x.cashEur)}
  else{eq(zeroSeedPrefixProof?.initialSeedCashEur,0);eq(x.cashEur,0)}
  near(x.equityEur,x.investedEur+x.cashEur);
  if(r.appliedExternalCashFlows.length){
   const f=x.externalCashFlowEur??0;
   if(prev===null)adjusted=r.initialCapitalEur*x.equityEur/Math.max(1e-9,r.initialCapitalEur+f);
   else if(prev+f>1e-9)adjusted*=x.equityEur/(prev+f);
  }else adjusted=x.equityEur;
  near(x.cashFlowAdjustedEquityEur!,adjusted);prev=x.equityEur;peak=Math.max(peak,adjusted);if(peak>0)maxDD=Math.max(maxDD,(peak-adjusted)/peak*100);
 }
 near(p.maxDrawdownPct,maxDD);
 const old=r.equityPath.at(-1)!;
 console.error(JSON.stringify({nav111:id,status:p.status,checks,points:p.path.length,provenZeroPrefix:p.path.filter(x=>x.date<bookings[0].date).length,terminalOld:old.equityEur,terminalNew:p.path.at(-1)!.equityEur,summary:r.finalValueEur,oldMaxDD:r.decisionPathMaxDrawdownPct,newMaxDD:p.maxDrawdownPct,maxCashDelta:Math.max(...p.path.map((x,i)=>Math.abs(x.cashEur-r.equityPath[i].cashEur))),staticHold:r.staticBuyHoldFinalEur,deploymentRatiosChanged:r.deploymentHorizons.filter(h=>h.date&&h.investedPctOfEquity!==null).filter(h=>{const point=p.path.find(x=>x.date===h.date)!;return Math.abs(h.investedPctOfEquity!-100*point.investedEur/point.equityEur)>1e-9}).length}));
}
