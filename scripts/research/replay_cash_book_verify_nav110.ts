/** Independent valuation checks for the explicit capture token (synthetic only). */
import assert from 'node:assert/strict';
import {projectCashFromBookedAnchor,projectBookedCashPath,type CashAnchor,type ProjectionSettings} from './replay_cash_projection_nav105';
import {readReplayCashBookCapture,type ReplayCashBookCapture} from '../../src/investment/decision/replayCashBookCapture';
export function checkCapturedNav110(token:ReplayCashBookCapture,result:any,settings:ProjectionSettings,id:string){
 const rows=readReplayCashBookCapture(token);
 const copy=readReplayCashBookCapture(token);
 assert.deepEqual(rows,copy);
 copy[0].cashEur=-1; (copy[0].bookedSavingsIncomeByYear as Record<string,number>).test=-1;
 assert.deepEqual(readReplayCashBookCapture(token),rows);
 assert(!('researchCashBookCapture' in result));
 let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
 const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<.00002,`${id}: ${a} vs ${b}`);checks++};
 eq(rows[0].kind,'INITIAL');eq(rows.at(-1)!.kind,'FINAL');eq(rows.at(-1)!.date,result.endDate);
 for(const [i,x] of rows.entries()){
  eq(x.sequence,i);if(!i)continue;
  const prev=rows[i-1];assert(x.date>=prev.date);checks++;
  if(x.kind==='ACCRUAL'){
   const p=projectCashFromBookedAnchor(prev,x.date,settings);
   near(p.cashEur,x.cashEur);near(prev.grossInterestEur+p.grossInterestEur,x.grossInterestEur);near(prev.interestTaxEur+p.taxEur,x.interestTaxEur);
   for(const y of new Set([...Object.keys(p.bookedSavingsIncomeByYear),...Object.keys(x.bookedSavingsIncomeByYear)]))near(p.bookedSavingsIncomeByYear[y]??0,x.bookedSavingsIncomeByYear[y]??0);
  }else if(x.date===prev.date){near(prev.grossInterestEur,x.grossInterestEur);near(prev.interestTaxEur,x.interestTaxEur)}
 }
 const last=rows.at(-1)!;near(last.grossInterestEur,result.cashInterestEur);near(last.interestTaxEur,result.cashInterestTaxEur);
 near(last.cashEur,result.finalValueEur-result.equityPath.at(-1).investedEur);
 const grouped=[...new Map(rows.map(x=>[x.date,x])).values()];
 for(const x of grouped)near(projectBookedCashPath(grouped,[x.date],settings)[0].cashEur,x.cashEur);
 const dates=result.equityPath.map((p:any)=>p.date).filter((d:string)=>d>=grouped[0].date&&d<=last.date);
 const daily=projectBookedCashPath(grouped,dates,settings),sparse=dates.filter((_:string,i:number)=>i%17===0);
 eq(projectBookedCashPath(grouped,sparse,settings),daily.filter((_:any,i:number)=>i%17===0));
 const trades=rows.filter(x=>['BATCH','STATIC_BUY','STATIC_EXIT'].includes(x.kind));
 for(const date of new Set(trades.map(x=>x.date))){
  const onDay=trades.filter(x=>x.date===date);
  const signals=result.signals.filter((s:any)=>s.executed&&!s.isInitialAllocation&&s.executionDate===date&&s.unitsDelta!==0);
  const net=signals.reduce((v:number,s:any)=>v+(s.unitsDelta<0?s.notionalEur-s.feeEur-s.estimatedTaxEur:-s.notionalEur-s.feeEur),0);
  const recorded=onDay.reduce((v,x)=>v+x.cashEur-rows[x.sequence-1].cashEur,0);near(recorded,net);
  const year=date.slice(0,4),gain=signals.filter((s:any)=>s.unitsDelta<0).reduce((v:number,s:any)=>v+Math.max(0,s.realizedGainEur)*(1-(s.taxDeferredTransferEur??0)/s.notionalEur),0);
  const basisDelta=onDay.reduce((v,x)=>v+(x.bookedSavingsIncomeByYear[year]??0)-(rows[x.sequence-1].bookedSavingsIncomeByYear[year]??0),0);
  near(basisDelta,settings.tax.contextConfirmed?gain:0);
 }
 const flowRows=rows.filter(x=>x.kind==='EXTERNAL_FLOW');eq(flowRows.map(x=>x.date),result.appliedExternalCashFlows.map((f:any)=>f.appliedDate));
 for(const [i,x] of flowRows.entries())near(x.cashEur-rows[x.sequence-1].cashEur,result.appliedExternalCashFlows[i].amountEur);
 console.error(JSON.stringify({nav110:id,checks,bookings:rows.length,anchors:grouped.length,flows:flowRows.length,batches:rows.filter(x=>x.kind==='BATCH'||x.kind==='STATIC_BUY'||x.kind==='STATIC_EXIT').length,first:rows[0].date,last:last.date,terminalCash:last.cashEur,legacyPathCash:result.equityPath.at(-1).cashEur,daysProjected:dates.length,scope:'OPT_IN_ENGINE_CAPTURE_NO_RESULT_CHANGE'}));
}
