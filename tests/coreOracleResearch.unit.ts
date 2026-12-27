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
 for(const f of r.frontier){
  ck(Math.abs(Number(f.finalEur)-10000*exhaustive(prices,h,d,f.budget,c))<=0.005001,'independent frontier optimum');
  ck(f.switches<=f.budget&&f.cashIntervals===f.switches*d,'frontier feasible');
  ck(Math.abs(+f.finalEur + +f.shortfallToSelectedEur - +r.constrained.finalEur)<=0.011,'frontier shortfall');
  if(f.budget>0)ck(Math.abs(+f.finalEur - +r.frontier[f.budget-1].finalEur - Number(f.marginalEur))<=0.011,'frontier marginal');
 }
 ck(r.constrained.switches<=b&&r.constrained.cashIntervals===d*r.constrained.switches,'switch/cash budget');
 ck(r.constrained.holdingIntervals.slice(0,-1).every(x=>x>=h),'minimum hold completed before exit');
 ck(!r.tradeAuthorized&&!r.causalPrediction&&!r.brokerHistoricalAvailabilityVerified&&!r.fiscalityIncluded,'research-only status');
}
const clean=runCoreOracleResearch(dataset,request);
ck(clean.ideal.days[0].chosen===A&&clean.ideal.days[1].chosen===B,'winner in each common interval');
ck(clean.coverage.catalogueCount===8&&clean.coverage.missingCatalogue.length===6,'coverage shown explicitly');
ck(Number(clean.comparisons.bestHoldEur)<=Number(clean.constrained.finalEur),'buy and hold remains feasible');
// Independent arithmetic prior-label check, including no-lookahead and
// identical denominator for the hindsight majority baseline.
const pN=80,dates=Array.from({length:pN+1},(_,i)=>new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10));
const pv=[Array.from({length:pN+1},(_,i)=>100+i+(i%7)*3),Array.from({length:pN+1},(_,i)=>103+i+(i%11)*2)];
const pd={format:ORACLE_RESEARCH_FORMAT,series:[A,B].map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic pattern test',sourceSha256:String(k).repeat(64),observations:dates.map((date,i)=>({date,nav:String(pv[k][i])}))}))};
const pr=runCoreOracleResearch(pd,{...request,start:dates[0],end:dates.at(-1)!,asOf:dates.at(-1)!,scenario:{...request.scenario,maxSwitches:0}});
const factor=(k:number,t:number)=>pv[k][t+1]/pv[k][t];
const select=(a:number,b:number,low=false)=>Math.abs(a-b)<1e-14?-1:(low?a<b:a>b)?0:1;
for(const m of pr.patterns.metrics){
 let eligible=0,hits=0,targetTies=0,predictorTies=0;const counts=[0,0];
 for(let t=m.lookback;t<pN;t++){
  const target=select(factor(0,t),factor(1,t));
  if(target<0){targetTies++;continue}
  let scores:number[];
  if(m.name==='Menor varianza 20')scores=pv.map((_,k)=>{const a=Array.from({length:20},(_,i)=>factor(k,t-20+i));const avg=a.reduce((s,x)=>s+x,0)/20;return a.reduce((s,x)=>s+(x-avg)**2,0)});
  else scores=pv.map(p=>p[t]/p[t-m.lookback]);
  const pred=select(scores[0],scores[1],m.name==='Menor varianza 20');
  if(pred<0){predictorTies++;continue}
  eligible++;hits+=Number(pred===target);counts[target]++;
 }
 ck(m.eligible===eligible&&m.hits===hits&&m.targetTies===targetTies&&m.predictorTies===predictorTies&&m.majorityHits===Math.max(...counts),'independent prior-label metrics '+m.name);
}
const tie=structuredClone(dataset);tie.series[1].observations=tie.series[0].observations.map(x=>({...x}));const tr=runCoreOracleResearch(tie,request);
ck(tr.ideal.tieIntervals===6&&tr.ideal.switches===0,'exact ties, deterministic lexical selection');
ck(tr.patterns.metrics.every(m=>m.eligible===0&&m.hits===0),'all ties not predictive evidence');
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

// Optional matrix: same exact period/data/cost/maximum budget, 20 distinct
// scenarios and complete budget frontiers, no truncation or policy authority.
const md={...request,start:dates[0],end:dates[15],asOf:dates.at(-1)!,scenario:{minimumHold:5,delay:1,maxSwitches:2,costBps:10}};
const matrix=runCoreOracleResearch(pd,{...md,sensitivity:true});
let mc=0;
function mx(b:boolean,label:string){assert.ok(b,label);mc++;}
mx(matrix.sensitivity?.length===20,'20 predefined scenarios');
mx(runCoreOracleResearch(pd,md).sensitivity===null,'matrix opt-in');
const mprices=pv.map(p=>p.slice(0,16));
for(const [i,row] of matrix.sensitivity!.entries()){
 const h=[5,10,20,40,60][Math.floor(i/4)],d=[1,3,5,8][i%4];
 mx(row.minimumHold===h&&row.delay===d&&row.costBps===10&&row.maxSwitches===2,'fixed ordered grid');
 const single=runCoreOracleResearch(pd,{...md,scenario:{...md.scenario,minimumHold:h,delay:d}});
 mx(JSON.stringify(row.frontier)===JSON.stringify(single.frontier),'identical standalone frontier');
 for(const f of row.frontier){
  mx(Math.abs(Number(f.finalEur)-10000*exhaustive(mprices,h,d,f.budget,10))<=0.005001,'independent matrix exhaustive');
  mx(f.cashIntervals===f.switches*d&&f.holdingIntervals.reduce((sum,n)=>sum+n,0)+f.cashIntervals===15,'exact feasible timing');
 }
 mx(Math.abs(+row.frontier.at(-1)!.finalEur-Number(matrix.comparisons.bestHoldEur)-Number(row.gainOverBestHoldEur))<=0.011,'gain in euros vs best hold');
}
const moreDates=Array.from({length:134},(_,i)=>new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10));
const many={format:ORACLE_RESEARCH_FORMAT,series:oracleCatalogue.slice(0,5).map((f,k)=>({isin:f.isin,currency:'EUR',sourceLabel:'synthetic bounds',sourceSha256:String(k).repeat(64),observations:moreDates.map((date,i)=>({date,nav:String(100+i+k)}))}))};
const mr={...request,start:moreDates[0],end:moreDates.at(-1)!,asOf:moreDates.at(-1)!,sensitivity:true};
assert.throws(()=>runCoreOracleResearch({...many,series:many.series.slice(0,2)},mr),/Matriz: máximo 132/);mc++;
assert.throws(()=>runCoreOracleResearch(many,{...mr,end:moreDates[132]}),/Matriz: máximo 132/);mc++;
assert.throws(()=>runCoreOracleResearch({...many,series:many.series.slice(0,2)},{...mr,end:moreDates[132],scenario:{...mr.scenario,maxSwitches:9}}),/Matriz: máximo 132/);mc++;
assert.throws(()=>runCoreOracleResearch(pd,{...md,sensitivity:'yes' as any}),/Control de sensibilidad inválido/);mc++;
const nonMatrix=runCoreOracleResearch({...many,series:many.series.slice(0,2)},{...mr,sensitivity:false,scenario:{...mr.scenario,maxSwitches:0}});
mx(nonMatrix.intervals===133&&nonMatrix.sensitivity===null,'single calculation retains normal budget');
const zero=runCoreOracleResearch(pd,{...md,sensitivity:true,scenario:{...md.scenario,maxSwitches:0}});
mx(zero.sensitivity!.every(row=>row.frontier.length===1&&row.frontier[0].finalEur===zero.comparisons.bestHoldEur&&row.gainOverBestHoldEur==='0.00'),'zero switches remains buy and hold');
console.log('coreOracleResearch matrix PASS',mc,'assertions, all twenty scenarios, strict limits');

// Manual effort is an equivalent terminal penalty, not a transfer fee.
// Independent integer-cent ranking and irregular calendar reconstruction.
let ec=0;
const irregular=structuredClone(dataset);
const irregularDates=['2025-01-03','2025-01-06','2025-01-07','2025-01-10','2025-01-13','2025-01-14','2025-01-20'];
irregular.series.forEach(s=>s.observations.forEach((v,i)=>{v.date=irregularDates[i]}));
const ir={...request,start:irregularDates[0],end:irregularDates.at(-1)!,asOf:irregularDates.at(-1)!,scenario:{minimumHold:1,delay:1,maxSwitches:3,costBps:10}};
for(const effort of [0,10,25,50,100,10000]){
 const r=runCoreOracleResearch(irregular,{...ir,effortEurPerSwitch:effort,sensitivity:true});
 for(const row of [{delay:ir.scenario.delay,frontier:r.frontier,effortTradeoff:r.effortTradeoff},...r.sensitivity!]){
  const days=(a:number,b:number)=>(new Date(irregularDates[b]).getTime()-new Date(irregularDates[a]).getTime())/86400000;
  for(const f of row.frontier){
   let t=0,cash=0;const holds=[];
   for(const [i,n] of f.holdingIntervals.entries()){
    holds.push(days(t,t+n));t+=n;if(i<f.switches){cash+=days(t,t+row.delay);t+=row.delay;}
   }
   assert.deepEqual(f.completedHoldingCalendarDays,holds.slice(0,-1));assert.equal(f.finalHoldingCalendarDays,holds.at(-1));assert.equal(f.cashCalendarDays,cash);assert.equal(t,6);ec+=4;
  }
  const score=(f:typeof row.frontier[number])=>Math.round(Number(f.finalEur)*100)-100*effort*f.switches;
  const ranking=[...row.frontier].sort((a,b)=>score(b)-score(a)||a.switches-b.switches||a.budget-b.budget);
  assert.equal(row.effortTradeoff.budget,ranking[0].budget);assert.equal(row.effortTradeoff.scoreEur,(score(ranking[0])/100).toFixed(2));assert.equal(row.effortTradeoff.terminalShortfallEur,((Math.round(Number(row.frontier.at(-1)!.finalEur)*100)-Math.round(Number(ranking[0].finalEur)*100))/100).toFixed(2));ec+=3;
 }
}
for(const effort of [-1,0.5,NaN,Infinity,10001,'10',null]){assert.throws(()=>runCoreOracleResearch(irregular,{...ir,effortEurPerSwitch:effort as number}),/Esfuerzo por cambio/);ec++;}
console.log('coreOracleResearch effort PASS',ec,'independent calendar and ranking assertions');

// NAV46: daily winners include exact ties. The ideal return is identical for
// each tie choice; a reported switch count must not introduce unnecessary work.
const tiedDates=ds.slice(0,4);
const tiedPrices=[[100,100,100,100],[100,110,110,121]];
const td={format:ORACLE_RESEARCH_FORMAT,series:[A,B].map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic NAV46',sourceSha256:String(k).repeat(64),observations:tiedDates.map((date,i)=>({date,nav:String(tiedPrices[k][i])}))}))};
const tReq={...request,start:tiedDates[0],end:tiedDates.at(-1)!,asOf:tiedDates.at(-1)!};
const nav46=runCoreOracleResearch(td,tReq);
assert.equal(nav46.ideal.finalEur,'12100.00');
assert.equal(nav46.ideal.switches,0,'equal-return tie must not manufacture two unnecessary switches');
assert.deepEqual(nav46.ideal.days.map(x=>x.chosen),[B,B,B]);
assert.deepEqual(nav46.ideal.days.map(x=>x.returnPct),['10.00000000','0.00000000','10.00000000']);
assert.deepEqual(nav46.ideal.days.map(x=>x.capitalEur),['11000.00','11000.00','12100.00']);
assert.equal(gr.ideal.days.reduce((n,x)=>n+x.excludedLabels,0),gr.excludedUnionLabels.length);
assert.equal(gr.ideal.days.find(x=>x.excludedLabels===1)?.calendarDays,4);
assert.equal(gr.ideal.days.at(-1)?.capitalEur,gr.ideal.finalEur);
// Independent enumeration of all winning paths using only integer products;
// no call to the production tie-selection implementation.
const names=[A,B,oracleCatalogue.find(x=>x.isin!==A&&x.isin!==B)!.isin].sort();let seed=46,count46=0;
for(let sample=0;sample<120;sample++){
  const returns=names.map(()=>Array.from({length:5},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+((seed>>>16)%3);}));
  const p=returns.map(row=>row.reduce((xs,x)=>[...xs,xs.at(-1)!*x],[100]));
  const d=ds.slice(0,6);const input={format:ORACLE_RESEARCH_FORMAT,series:names.map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic enumeration',sourceSha256:String(k).repeat(64),observations:d.map((date,i)=>({date,nav:String(p[k][i])}))}))};
  const r=runCoreOracleResearch(input,{...request,start:d[0],end:d.at(-1)!,asOf:d.at(-1)!,scenario:{...request.scenario,maxSwitches:0}});
  let best=-1,min=Infinity;const all:string[][]=[];
  function visit(path:number[],wealth:number,changes:number){
    const t=path.length;if(t===5){if(wealth>best){best=wealth;min=changes;all.length=0;}if(wealth===best&&changes<min){min=changes;all.length=0;}if(wealth===best&&changes===min)all.push(path.map(k=>names[k]));return;}
    for(let k=0;k<names.length;k++)visit([...path,k],wealth*returns[k][t],changes+Number(t>0&&path.at(-1)!==k));
  }
  visit([],1,0);assert.equal(Number(r.ideal.finalEur),10000*best);assert.equal(r.ideal.switches,min);assert.ok(all.some(x=>x.join('|')===r.ideal.days.map(y=>y.chosen).join('|')));count46+=3;
  assert.equal(r.ideal.days.at(-1)?.capitalEur,r.ideal.finalEur);assert.equal(r.ideal.days.reduce((s,x)=>s+x.calendarDays,0),7);count46+=2;
}
console.log('NAV46 exact tie path and interval evidence PASS',count46+8,'checks; 120 independent exhaustive paths');

// NAV48: independently follow the selected transfer dates and fund NAVs.
// Fees at exit, no growth while cash is in transit, immediate switch if delay=0.
let nav48=0;
for(const d of [0,1,2])for(const c of [0,10,100])for(const b of [0,1,2])for(const effort of [0,50,10000]){
 const r=runCoreOracleResearch(dataset,{...request,scenario:{minimumHold:1,delay:d,maxSwitches:b,costBps:c},effortEurPerSwitch:effort});
 for(const [trace,expected,cashCount,switchCount] of [[r.constrainedTrace,r.constrained.finalEur,r.constrained.cashIntervals,r.constrained.switches],[r.effortTrace,r.effortTradeoff.finalEur,r.effortTradeoff.cashIntervals,r.effortTradeoff.switches]] as const){
  let balance=10000,fees=0,cash=0,changes=0,current=trace.initialIsin,remaining=0;
  assert.equal(trace.rows.length,ds.length-1);nav48++;
  for(const [i,row] of trace.rows.entries()){
   assert.equal(row.from,ds[i]);assert.equal(row.to,ds[i+1]);assert.ok(Math.abs(+row.openingEur-balance)<=.005001);nav48+=3;
   if(row.transferTo){assert.equal(remaining,0);assert.notEqual(current,row.transferTo);changes++;current=row.transferTo;remaining=d;const fee=balance*c/10000;fees+=fee;balance-=fee;assert.ok(Math.abs(+row.feeEur-fee)<=.005001);nav48+=3;}
   else{assert.equal(row.feeEur,'0.00');nav48++;}
   if(remaining>0){assert.equal(row.fundIsin,null);assert.equal(row.intervalReturnPct,'0.00000000');remaining--;cash++;nav48+=2;}
   else{assert.equal(row.fundIsin,current);const k=current===A?0:1;const factor=prices[k][i+1]/prices[k][i];balance*=factor;assert.ok(Math.abs(+row.intervalReturnPct-(factor-1)*100)<.000001);nav48+=2;}
   assert.ok(Math.abs(+row.closingEur-balance)<=.005001);
   const k=trace.bestHoldIsin===A?0:1;assert.ok(Math.abs(+row.bestHoldEur-10000*prices[k][i+1]/prices[k][0])<=.005001);nav48+=2;
  }
  assert.equal(trace.finalEur,expected);assert.equal(trace.rows.at(-1)?.closingEur,expected);assert.equal(cash,cashCount);assert.equal(changes,switchCount);assert.ok(Math.abs(+trace.totalFeesEur-fees)<=.005001);nav48+=5;
 }
}
console.log('NAV48 trace PASS',nav48,'independent per-interval and fee checks');
