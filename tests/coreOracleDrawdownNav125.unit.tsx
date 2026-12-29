import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {exactOracleDrawdownNav125 as dd,type OracleDrawdownPoint} from '../src/investment/research/coreOracleDrawdownNav125';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT,oracleCatalogue} from '../src/investment/research/coreOracleResearch';
import {CORE_ORACLE_FIXED_GLOBAL_ISIN as global} from '../src/investment/research/coreOracleFixedGlobalNav124';
import {CoreOracleDrawdownNav125} from '../src/components/CoreOracleDrawdownNav125';
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const labels=['2025-01-03','2025-01-06','2025-01-10','2025-01-13','2025-01-14','2025-01-20','2025-01-22'];
const points=(values:number[])=>values.map((n,i)=>({date:labels[i],phase:'VL' as const,balance:{n:BigInt(n),d:1n}}));
for(let code=0;code<3125;code++){
 let k=code;const v=Array.from({length:5},()=>{const n=k%5+1;k=Math.floor(k/5);return n;});
 let worst=0,pi=-1,ti=-1;
 // Independent quadratic scan: first trough, highest earlier value,
 // latest occurrence of that high. Compare unrounded small ratios.
 for(let t=1;t<v.length;t++){
  const peak=Math.max(...v.slice(0,t)),p=v.lastIndexOf(peak,t-1);
  const loss=(peak-v[t])/peak;
  if(loss>worst){worst=loss;pi=p;ti=t;}
 }
 const actual=dd(points(v));eq(Math.abs(Number(actual.maxDrawdownPct)+100*worst)<1e-7,true);
 if(ti<0){eq(actual.status,'NO_DRAWDOWN');eq(actual.peak,null);eq(actual.trough,null);eq(actual.recovered,null);}
 else{
  const ri=v.findIndex((x,i)=>i>ti&&x>=v[pi]);eq(actual.peak?.date,labels[pi]);eq(actual.trough?.date,labels[ti]);eq(actual.recovered?.date??null,ri<0?null:labels[ri]);
  eq(actual.status,ri<0?'UNRECOVERED_AT_END':'RECOVERED');
 }
 const scaled=points(v).map(p=>({...p,balance:{n:p.balance.n*99999999999999999999n,d:7n}}));eq(dd(scaled),actual);
}
const fee:OracleDrawdownPoint={date:labels[1],phase:'EXIT_FEE',balance:{n:90n,d:1n}};
const p=[...points([100,100]).slice(0,2),fee,{date:labels[2],phase:'VL' as const,balance:{n:110n,d:1n}}];
eq(dd(p),{maxDrawdownPct:'-10.00000000',peak:{date:labels[1],phase:'VL'},trough:{date:labels[1],phase:'EXIT_FEE'},recovered:{date:labels[2],phase:'VL'},daysToTrough:0,daysToRecovery:4,status:'RECOVERED'});
for(const bad of [[],[fee,...points([1,2])], [...points([2,3]),fee],[...points([1,2]),{...fee,balance:{n:0n,d:1n}}], [...points([1,2]),{...points([3])[0]}]]){assert.throws(()=>dd(bad));checks++;}
const other=oracleCatalogue.filter(x=>x.isin!==global).slice(0,2).map(x=>x.isin);
const data=(withGlobal=true)=>({format:ORACLE_RESEARCH_FORMAT,series:[...(withGlobal?[{isin:global,nav:[100,105,95,90,84,82,80]}]:[]),{isin:other[0],nav:[100,130,80,150,110,220,210]},{isin:other[1],nav:[100,90,120,100,150,80,220]}].map(s=>({isin:s.isin,currency:'EUR',sourceLabel:s.isin+'.csv',sourceSha256:'0'.repeat(64),observations:s.nav.map((nav,i)=>({date:labels[i],nav:String(nav)}))}))});
for(const timingUnit of ['COMMON_INTERVALS','CALENDAR_DAYS'] as const)for(const delay of [0,1,3])for(const costBps of [0,100,1000])for(const effortEurPerSwitch of [0,10000]){
 const req={start:labels[0],end:labels.at(-1)!,asOf:'2025-02-01',capitalEur:'1000',scenario:{minimumHold:1,delay,maxSwitches:3,costBps,timingUnit},effortEurPerSwitch};
 const r=runCoreOracleResearch(data(),req),d=r.drawdownComparisonNav125;
 eq(d.global?.maxDrawdownPct,'-23.80952381');eq(d.global?.peak?.date,labels[1]);eq(d.global?.trough?.date,labels[6]);eq(d.global?.status,'UNRECOVERED_AT_END');eq(d.maximum.maxDrawdownPct,r.constrained.maxDrawdownPct);
 const no=runCoreOracleResearch(data(false),req);eq(no.drawdownComparisonNav125.global,null);
 const large=runCoreOracleResearch(data(),{...req,capitalEur:'1000000',effortEurPerSwitch:0});eq(large.drawdownComparisonNav125.maximum,d.maximum);
 const html=renderToStaticMarkup(<CoreOracleDrawdownNav125 comparison={d}/>);eq(html.includes('No recuperado al cierre'),true);eq(html.includes('Caída máxima y recuperación'),true);
 eq(renderToStaticMarkup(<CoreOracleDrawdownNav125 comparison={no.drawdownComparisonNav125}/>).includes('N/D: falta CSV exacto'),true);
}
console.log('NAV125',checks,'checks PASS; exhaustive path DD, fee-phase trough, scale, global missing, real oracle variants');
