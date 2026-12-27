import assert from 'node:assert/strict';
import { ORACLE_RESEARCH_FORMAT, oracleCatalogue, runCoreOracleResearch } from '../src/investment/research/coreOracleResearch';
const A='IE00B03HD191', B='IE00B5456744';
const ds=['2025-01-02','2025-01-03','2025-01-06','2025-01-07','2025-01-08','2025-01-09','2025-01-10'];
const prices=[[100,102,90,92,110,109,108],[100,100,95,101,108,112,106]];
const dataset={format:ORACLE_RESEARCH_FORMAT,series:[A,B].map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic test only',sourceSha256:String(k).repeat(64),observations:ds.map((date,i)=>({date,nav:String(prices[k][i])}))}))};
const request={start:ds[0],end:ds.at(-1)!,asOf:'2025-01-10',capitalEur:'10000',scenario:{minimumHold:1,delay:1,maxSwitches:2,costBps:10}};
assert.equal(oracleCatalogue.length,8);
let checks=0;
function ck(b:boolean,label:string){assert.ok(b,label);checks++}
function exhaustive(data:number[][],h:number,d:number,b:number,c:number):number{
 const N=data[0].length-1;
 function visit(t:number,k:number,left:number):number {
  let best=data[k][N]/data[k][t];
  if(left)for(let u=t+h;u+d<N;u++)for(let dest=0;dest<data.length;dest++)if(dest!==k)best=Math.max(best,(data[k][u]/data[k][t])*(1-c/10000)*visit(u+d,dest,left-1));
  return best;
 }
 return Math.max(...data.map((_,k)=>visit(0,k,b)));
}
for(const h of [1,2,3])for(const d of [0,1,2])for(const b of [0,1,2])for(const c of [0,10]){
 const r=runCoreOracleResearch(dataset,{...request,scenario:{minimumHold:h,delay:d,maxSwitches:b,costBps:c}});
 ck(Math.abs(Number(r.constrained.finalEur)-10000*exhaustive(prices,h,d,b,c))<=0.005001,'independent exhaustive optimum');
 ck(r.constrained.switches<=b&&r.constrained.cashIntervals===d*r.constrained.switches,'switch/cash budget');
 ck(r.constrained.holdingIntervals.slice(0,-1).every(x=>x>=h),'minimum hold completed before exit');
 ck(!r.tradeAuthorized&&!r.causalPrediction&&!r.brokerHistoricalAvailabilityVerified&&!r.fiscalityIncluded,'research-only status');
}
const clean=runCoreOracleResearch(dataset,request);
ck(clean.ideal.days[0].chosen===A&&clean.ideal.days[1].chosen===B,'winner in each common interval');
ck(clean.coverage.catalogueCount===8&&clean.coverage.missingCatalogue.length===6,'coverage shown explicitly');
ck(Number(clean.comparisons.bestHoldEur)<=Number(clean.constrained.finalEur),'buy and hold remains feasible');
const tie=structuredClone(dataset);tie.series[1].observations=tie.series[0].observations.map(x=>({...x}));const tr=runCoreOracleResearch(tie,request);
ck(tr.ideal.tieIntervals===6&&tr.ideal.switches===0,'exact ties, deterministic lexical selection');
const gap=structuredClone(dataset);gap.series[1].observations.splice(2,1);const gr=runCoreOracleResearch(gap,request);
ck(gr.excludedUnionLabels.length===1&&gr.excludedUnionLabels[0]===ds[2]&&gr.intervals===5,'common labels only; no fill');
function rejects(fn:()=>unknown){assert.throws(fn);checks++}
for(const mutate of [
 (x:typeof dataset)=>{x.series[1].isin='IE00B18GC888'},
 (x:typeof dataset)=>{x.series[1].isin=A},
 (x:typeof dataset)=>{x.series[1].currency='USD'},
 (x:typeof dataset)=>{x.series[1].sourceSha256='not-a-hash'},
 (x:typeof dataset)=>{x.series[1].observations[0].nav='0'},
 (x:typeof dataset)=>{x.series[1].observations[0].nav='1e2'},
 (x:typeof dataset)=>{x.series[1].observations[1].date=x.series[1].observations[0].date},
 (x:typeof dataset)=>{x.series[1].observations.at(-1)!.date='2025-01-11'},
 (x:typeof dataset)=>{x.series[1].observations[1].date='2025-02-30'},
 (x:typeof dataset)=>{x.series[1].observations.shift()},
 (x:typeof dataset)=>{(x as any).tradingSignal=true}
]){
 const copy=structuredClone(dataset);mutate(copy);rejects(()=>runCoreOracleResearch(copy,request));
}
rejects(()=>runCoreOracleResearch(dataset,{...request,start:'2025-01-04'}));
rejects(()=>runCoreOracleResearch(dataset,{...request,scenario:{...request.scenario,costBps:-1}}));
rejects(()=>runCoreOracleResearch(dataset,{...request,scenario:{...request.scenario,maxSwitches:21}}));
rejects(()=>runCoreOracleResearch(dataset,{...request,scenario:{...request.scenario,minimumHold:0}}));
console.log('coreOracleResearch PASS',checks,'assertions, 54 exhaustive scenarios, no network/portfolio');
