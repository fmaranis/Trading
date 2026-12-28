/** NAV96 research-only chronological transfer model: no live broker, strategy or user portfolio.
 * Date labels in these fixtures are assumed observable at each tick, NOT real NAV publication evidence. */
import assert from 'node:assert/strict';
import {consumeReplayFiscalLots,deferredReplayFiscalLots,fiscalBasis,type ReplayFiscalLot} from '../../src/investment/decision/replayFiscalLots';

type Tick={date:string,a?:number,b?:number,flow?:number,withdraw?:number,review?:boolean,validate?:boolean};
type Mode='COMMON_REVALIDATE'|'SEQUENTIAL_CONDITIONAL';
type E={date:string,type:'SALE'|'BUY'|'TRANSFER'|'TAX'|'FLOW'|'REVIEW',amount:number};
type Snapshot={date:string,unitsA:number,unitsB:number,freeCash:number,pending:number,unresolvedTax:number,basisA:number,basisB:number,bDates:string[],markedEquity:number|null,status:string,events:E[]};
type Input={mode:Mode,requested:number,sourceUnits:number,lots:ReplayFiscalLot[],openingCash?:number,rate:number,allowSequential:boolean};
const round=(v:number)=>Math.round(v*1e8)/1e8;
const eq=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
/** Simulation of ONE already recorded intent. No schedule choice, cancellation or order dispatch. */
function simulate(input:Input,ticks:Tick[]):Snapshot[]{
 let a=input.sourceUnits,b=0,cash=input.openingCash??0,pending=0,provisionalTax=0,markA:number|undefined=10,markB:number|undefined=10;
 let aLots=input.lots.map(x=>({...x})),bLots:ReplayFiscalLot[]=[],consumed:ReplayFiscalLot[]=[],gross=0,paired=0;
 let status='WAITING';const events:E[]=[],out:Snapshot[]=[];
 const emit=(date:string,type:E['type'],amount:number)=>events.push({date,type,amount:round(amount)});
 const sell=(date:string,price:number)=>{
  const fiscal=consumeReplayFiscalLots(aLots,a);aLots=fiscal.remaining;consumed=fiscal.consumed;
  gross=a*price;paired=Math.min(gross,input.requested);a=0;pending=paired;
  const gain=Math.max(0,gross-fiscal.costEur),tax=gross>0?gain*(gross-paired)/gross*input.rate:0;
  // Until subscription is completed, eligibility is unresolved and deferred gain is not asserted.
  provisionalTax=gross>0?gain*paired/gross*input.rate:0;
  cash+=gross-paired-tax;emit(date,'SALE',gross);if(tax>0)emit(date,'TAX',tax);
 };
 const buy=(date:string,price:number)=>{
  assert.ok(pending>0);
  const spend=Math.min(input.requested,pending+cash),fresh=spend-pending;
  // Never borrow from a future sale; only the observed reserved proceeds and existing cash.
  assert.ok(fresh>=0&&fresh<=cash+1e-9);
  b+=spend/price;bLots.push(...deferredReplayFiscalLots(consumed,gross,pending,price));
  if(fresh>0)bLots.push({units:fresh/price,costEur:fresh,acquisitionDate:date});
  emit(date,'TRANSFER',pending);emit(date,'BUY',spend);
  cash-=fresh;pending=0;provisionalTax=0;status='COMPLETED';
 };
 for(let i=0;i<ticks.length;i++){
  const t=ticks[i];assert.ok(i===0||t.date>ticks[i-1].date,'strict observation order');
  if(t.a!==undefined){assert.ok(t.a>0);markA=t.a}if(t.b!==undefined){assert.ok(t.b>0);markB=t.b}
  if(t.flow!==undefined){assert.ok(t.flow>=0);cash+=t.flow;emit(t.date,'FLOW',t.flow)}
  if(t.withdraw!==undefined){assert.ok(t.withdraw>=0);if(t.withdraw>cash+1e-9){status='CONFLICT_WITHDRAWAL';}else{cash-=t.withdraw;emit(t.date,'FLOW',-t.withdraw)}}
  // A review can display only the current prefix. It cannot evaluate a competing
  // position decision until the production policy for conflicts is agreed.
  if(t.review&&(status==='WAITING'||status==='PENDING_DESTINATION'))emit(t.date,'REVIEW',0);
  if(input.mode==='COMMON_REVALIDATE'&&status==='WAITING'&&t.a!==undefined&&t.b!==undefined){
   if(t.validate===true){sell(t.date,t.a);if(pending>0)buy(t.date,t.b)}
   else status='REVALIDATION_REQUIRED'; // neither sale nor buy performed
  }else if(input.mode==='SEQUENTIAL_CONDITIONAL'&&input.allowSequential){
   if(status==='WAITING'&&t.a!==undefined){sell(t.date,t.a);status='PENDING_DESTINATION'}
   if(status==='PENDING_DESTINATION'&&t.b!==undefined&&pending>0)buy(t.date,t.b);
  }
  assert.ok(cash>=-1e-8&&pending>=0);
  const marked=(a>0&&markA===undefined)||(b>0&&markB===undefined)?null:round(a*(markA??0)+b*(markB??0)+cash+pending);
  out.push({date:t.date,unitsA:round(a),unitsB:round(b),freeCash:round(cash),pending:round(pending),unresolvedTax:round(provisionalTax),basisA:round(fiscalBasis(aLots)),basisB:round(fiscalBasis(bLots)),bDates:bLots.map(l=>l.acquisitionDate),markedEquity:marked,status,events:events.map(e=>({...e}))});
 }
 return out;
}
const base:Omit<Input,'mode'>={requested:3000,sourceUnits:100,lots:[{units:100,costEur:1000,acquisitionDate:'2020-10-27'}],rate:.30,allowSequential:true};
const t=(n:number,vals:Omit<Tick,'date'>={}):Tick=>({date:new Date(Date.UTC(2020,9,27+n)).toISOString().slice(0,10),...vals});
const run=(mode:Mode,quotes:Tick[],p:Partial<Input>={})=>simulate({...base,...p,mode},quotes);
let n=0;const ck=(b:unknown)=>{assert.ok(b);n++};const same=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};
const result:any[]=[];
for(const mode of ['COMMON_REVALIDATE','SEQUENTIAL_CONDITIONAL'] as const){
 for(const overlap of [false,true]){
  // Exact NAV95 date-label pattern for A/B and fixed B price 10.
  // Decision is t(1) (28 Oct); t(2) is the very first possible execution date.
  const quotes=(future:number):Tick[]=>[
    t(2,overlap?{}:{a:10}),t(3,overlap?{review:true}:{b:10,review:true}),t(4),
    t(5,{a:future,b:10,validate:true}),t(6,{a:future,b:10})];
  const a=run(mode,quotes(20)),b=run(mode,quotes(40));
  same(a.slice(0,3),b.slice(0,3));same(a.slice(0,3),run(mode,quotes(20).slice(0,3)));
  if(mode==='SEQUENTIAL_CONDITIONAL'&&!overlap){
   ck(a[0].unitsA===0&&a[0].unitsB===0&&a[0].pending===1000);
   ck(a[1].unitsB===100&&a[1].pending===0&&a[1].markedEquity===1000);
   same(a,b); // no later A quote used after already exiting it on t(2)
  }else{
   ck(a[1].unitsB===0&&a[1].unitsA===100&&a[1].freeCash===0);
   ck(a[1].events.some(e=>e.type==='REVIEW'));ck(!a[1].events.some(e=>e.type==='SALE'||e.type==='BUY'));
  }
  for(const rows of [a,b]){
   const end=rows.at(-1)!;ck(end.status==='COMPLETED'&&end.pending===0&&end.unresolvedTax===0);
   const sale=end.events.find(e=>e.type==='SALE')!,purchase=end.events.find(e=>e.type==='BUY')!;
   ck(purchase.date>=sale.date);
   if(mode==='SEQUENTIAL_CONDITIONAL'&&!overlap)ck(sale.date===t(2).date&&purchase.date===t(3).date);
   else ck(sale.date===t(5).date&&purchase.date===t(5).date);
   ck(end.bDates[0]==='2020-10-27');
   const sales=end.events.filter(e=>e.type==='SALE').reduce((s,e)=>s+e.amount,0);
   const buys=end.events.filter(e=>e.type==='BUY').reduce((s,e)=>s+e.amount,0);
   const tax=end.events.filter(e=>e.type==='TAX').reduce((s,e)=>s+e.amount,0);
   eq(end.freeCash,sales-buys-tax);n++;eq(end.markedEquity!,end.freeCash+end.unitsB*10);n++;
  }
  result.push({mode,overlap,prefix:a.slice(0,3),future20:a.at(-1),future40:b.at(-1)});
 }
}
// Different calendar: destination quotes only before sale and after sale; no common day.
const gap=[t(3,{b:10,review:true}),t(4,{a:20}),t(5,{b:25,review:true}),t(6,{b:26})];
const common=run('COMMON_REVALIDATE',gap);ck(common.at(-1)!.status==='WAITING'&&common.at(-1)!.unitsA===100);
const seq=run('SEQUENTIAL_CONDITIONAL',gap);ck(seq[1].pending===2000&&seq[1].freeCash===0&&seq[1].unresolvedTax===300&&seq[1].unitsB===0);ck(seq[2].status==='COMPLETED'&&seq[2].unitsB===80&&seq[2].basisB===1000);
same(seq.slice(0,2),run('SEQUENTIAL_CONDITIONAL',gap.slice(0,2)));ck(seq[1].markedEquity===2000);ck(seq[3].markedEquity===2080);
const missing=run('SEQUENTIAL_CONDITIONAL',gap.slice(0,2));ck(missing.at(-1)!.status==='PENDING_DESTINATION'&&missing.at(-1)!.unresolvedTax===300&&missing.at(-1)!.events.every(e=>e.type!=='TRANSFER'));
const noAuth=run('SEQUENTIAL_CONDITIONAL',gap,{allowSequential:false});ck(noAuth.every(x=>x.unitsA===100&&x.pending===0));
const revalidate=run('COMMON_REVALIDATE',[t(3,{a:20,b:25})]);ck(revalidate[0].status==='REVALIDATION_REQUIRED'&&revalidate[0].events.length===0&&revalidate[0].unitsA===100);
const flow=run('SEQUENTIAL_CONDITIONAL',[t(3,{a:20}),t(4,{flow:400,withdraw:100,review:true}),t(5,{b:25})]);ck(flow[1].freeCash===300&&flow[1].pending===2000);ck(flow[2].unitsB===92&&flow[2].basisB===1300&&flow[2].bDates.includes(t(5).date));
const withdrawal=run('SEQUENTIAL_CONDITIONAL',[t(3,{a:20}),t(4,{withdraw:100}),t(5,{b:25})]);ck(withdrawal[1].status==='CONFLICT_WITHDRAWAL'&&withdrawal[1].pending===2000&&withdrawal[1].freeCash===0&&withdrawal[2].unitsB===0);
// Partial and losing sale carry the same pro-rata FIFO basis contract as NAV93.
const partial=run('SEQUENTIAL_CONDITIONAL',[t(3,{a:20}),t(5,{b:25})],{requested:600});ck(partial[0].pending===600&&partial[0].freeCash===1190&&partial[0].unresolvedTax===90);ck(partial[1].basisB===300&&partial[1].unitsB===24);
const loss=run('SEQUENTIAL_CONDITIONAL',[t(3,{a:5}),t(5,{b:25})]);ck(loss[0].pending===500&&loss[0].unresolvedTax===0);ck(loss[1].basisB===1000&&loss[1].unitsB===20);
const multi=run('SEQUENTIAL_CONDITIONAL',[t(3,{a:20}),t(5,{b:25})],{lots:[{units:40,costEur:400,acquisitionDate:'2019-01-01'},{units:60,costEur:900,acquisitionDate:'2020-01-01'}]});ck(multi[1].basisB===1300);same(multi[1].bDates,['2019-01-01','2020-01-01']);
console.log(JSON.stringify({scenarios:result,distinctCalendar:{common:common.at(-1),sequential:seq},missingDestination:missing.at(-1),revalidate:revalidate[0],partial,loss,externalFlow:flow,blockedWithdrawal:withdrawal},null,2));
console.log('NAV96 research-only PASS',n,'checks; no production policy selected');
