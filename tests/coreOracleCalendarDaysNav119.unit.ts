import assert from 'node:assert/strict';
import { ORACLE_RESEARCH_FORMAT, oracleCatalogue, runCoreOracleResearch, type OracleRequest } from '../src/investment/research/coreOracleResearch';
const ids=oracleCatalogue.slice(0,3).map(x=>x.isin).sort();
let checks=0; const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<=0.005001, String(a)+' versus '+String(b));checks++};
const days=['2025-01-03','2025-01-06','2025-01-10','2025-01-13','2025-01-14','2025-01-20','2025-01-22'];
const dayDelta=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
function dataset(prices:number[][],labels:string[],extra=false){
 return {format:ORACLE_RESEARCH_FORMAT,series:prices.map((p,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic only',sourceSha256:String(k).repeat(64),observations:[...p.map((nav,i)=>({date:labels[i],nav:String(nav)})),...(extra&&k===0?[{date:'2025-01-07',nav:'123'}]:[])].sort((a,b)=>a.date.localeCompare(b.date))}))};
}
function exhaustive(prices:number[][],labels:string[],h:number,d:number,b:number,c:number){
 const N=labels.length-1;
 function visit(t:number,k:number,left:number):number{
  let best=prices[k][N]/prices[k][t];
  if(left)for(let u=t+1;u<N;u++){
   if(dayDelta(labels[t],labels[u])<h)continue;
   const e=labels.findIndex((date,i)=>i>=u&&dayDelta(labels[u],date)>=d);
   if(e<0||e>=N)continue;
   for(let j=0;j<prices.length;j++)if(j!==k)best=Math.max(best,prices[k][u]/prices[k][t]*(1-c/10000)*visit(e,j,left-1));
  }return best;
 }
 return 10000*Math.max(...prices.map((_,k)=>visit(0,k,b)));
}
const p=[[100,150,50,48,40,35,30],[100,95,85,110,180,200,220],[100,105,95,90,84,82,80]];
const base:OracleRequest={start:days[0],end:days.at(-1)!,asOf:days.at(-1)!,capitalEur:'10000',scenario:{minimumHold:3,delay:1,maxSwitches:2,costBps:0}};
const source=dataset(p,days,true);
const legacy=runCoreOracleResearch(source,base);
const cal=runCoreOracleResearch(source,{...base,scenario:{...base.scenario,timingUnit:'CALENDAR_DAYS'}});
assert.notEqual(legacy.constrained.finalEur,cal.constrained.finalEur);checks++;
eq(cal.excludedUnionLabels,['2025-01-07']);eq(cal.commonLabels,7);eq(cal.ideal,legacy.ideal);eq(cal.comparisons,legacy.comparisons);eq(cal.patterns,legacy.patterns);
console.log('NAV119 fixture legacy',legacy.constrained.finalEur,legacy.constrained.events,'calendar',cal.constrained.finalEur,cal.constrained.events);
let seed=119;
for(let sample=0;sample<12;sample++){
 const prices=p.map((_,k)=>days.map((__,i)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 70+((seed>>>16)%120)+k+i}));
 const input=dataset(prices,days,sample%2===0);
 for(const h of [1,3,7,30])for(const d of [0,1,4,8])for(const b of [0,1,2])for(const c of [0,40]){
  const r=runCoreOracleResearch(input,{...base,scenario:{minimumHold:h,delay:d,maxSwitches:b,costBps:c,timingUnit:'CALENDAR_DAYS'},effortEurPerSwitch:20});
  const result=r.constrained;
  near(Number(result.finalEur),exhaustive(prices,days,h,d,b,c));
  for(const f of r.frontier){
   near(Number(f.finalEur),exhaustive(prices,days,h,d,f.budget,c));
   eq(f.completedHoldingCalendarDays.every(n=>n>=h),true);
   eq(f.completedHoldingCalendarDays.reduce((s,n)=>s+n,0)+f.finalHoldingCalendarDays+f.cashCalendarDays,dayDelta(days[0],days.at(-1)!));
   eq(f.holdingIntervals.reduce((s,n)=>s+n,0)+f.cashIntervals,days.length-1);
  }
  let previous=days[0],cash=0,outside=0;
  for(const e of result.events){
   eq(dayDelta(previous,e.exit)>=h,true);
   const next=days.find(x=>x>=e.exit&&dayDelta(e.exit,x)>=d);
   eq(e.entry,next);cash+=days.indexOf(e.entry)-days.indexOf(e.exit);outside+=dayDelta(e.exit,e.entry);previous=e.entry;
  }
  eq(result.cashIntervals,cash);eq(r.frontier.at(-1)!.cashCalendarDays,outside);
  eq(r.constrainedTrace.rows.filter(x=>x.fundIsin===null).length,cash);
  eq(r.constrainedTrace.rows.filter(x=>x.fundIsin===null).reduce((s,x)=>s+x.calendarDays,0),outside);
  eq(r.effortTrace.finalEur,r.effortTradeoff.finalEur);
  eq(r.tradeAuthorized,false);eq(r.causalPrediction,false);eq(r.brokerHistoricalAvailabilityVerified,false);
 }
}
const matrix=runCoreOracleResearch(source,{...base,scenario:{...base.scenario,timingUnit:'CALENDAR_DAYS'},sensitivity:true});
eq(matrix.sensitivity!.length,20);
for(const row of matrix.sensitivity!){
 const one=runCoreOracleResearch(source,{...base,scenario:{...base.scenario,minimumHold:row.minimumHold,delay:row.delay,timingUnit:'CALENDAR_DAYS'}});
 eq(row.frontier,one.frontier);
}
const explicit=runCoreOracleResearch(source,{...base,scenario:{...base.scenario,timingUnit:'COMMON_INTERVALS'}});
delete explicit.constrained.scenario.timingUnit;eq(explicit,legacy);
for(const v of ['BUSINESS_DAYS',0,null]){assert.throws(()=>runCoreOracleResearch(source,{...base,scenario:{...base.scenario,timingUnit:v as any}}),/Unidad temporal/);checks++;}
console.log('NAV119',checks,'checks PASS; irregular common labels, 1152 independent exhaustive scenarios, fees, effort, matrix, no brokers or trades');
