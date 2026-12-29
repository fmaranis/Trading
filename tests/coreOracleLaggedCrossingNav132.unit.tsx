import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleLaggedCrossingNav132} from '../src/components/CoreOracleLaggedCrossingNav132';
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const dates=Array.from({length:260},(_,i)=>new Date(Date.UTC(2020,0,i*2+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const near=(a:string|null,b:number)=>{assert.ok(a!==null&&Math.abs(Number(a)-b)<1e-7,a+' != '+b);checks++};
const input=(vals:number[][])=>({format:ORACLE_RESEARCH_FORMAT,series:vals.map((a,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:a.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
function verify(g:number[],a:number[],b:number[]){
 const vals=[g,a,b],d=inspectFullCoreGlobalEpisodesNav130(input(vals),dates.at(-1)!).laggedCrossingNav132;
 const groups=new Map<number,number[]>();
 // Independent enumeration from each label's running max, no future valley.
 for(let i=1;i<g.length;i++){
  const m=Math.max(...g.slice(0,i+1));if(g[i]===m)continue;
  const p=g.slice(0,i).lastIndexOf(m);if(g[i]*100>g[p]*95)continue;groups.set(p,[...(groups.get(p)??[]),i]);
 }
 const triggers=[...groups].map(([peak,ix])=>({peak,t:ix[0]}));
 if(!triggers.length){eq(d.status,'NO_CROSSINGS');return d;}
 eq(d.status,'AVAILABLE');if(d.status!=='AVAILABLE')throw Error('wrong status');
 eq(d.signals,triggers.length);eq(d.observationLag,1);eq(d.holdingIntervals,20);eq(d.costBps,10);
 for(const scenario of d.scenarios){
  const events=triggers.map((t,i)=>({...t,sale:t.t+1,entry:t.t+1+scenario.delay,end:t.t+1+scenario.delay+20,i}));
  const accepted:typeof events=[];let nOverlap=0,nOutside=0;
  for(const e of events){
   const c=scenario.cases[e.i];eq(c.signal,dates[e.t]);eq(c.peak,dates[e.peak]);
   if(accepted.some(p=>e.t<=p.end)){eq(c.status,'SKIPPED_OVERLAP');eq([c.sale,c.entry,c.end,c.keepReturnPct],[null,null,null,null]);nOverlap++;continue;}
   accepted.push(e);eq(c.sale,e.sale<g.length?dates[e.sale]:null);eq(c.entry,e.entry<g.length?dates[e.entry]:null);eq(c.end,e.end<g.length?dates[e.end]:null);
   if(e.end>=g.length){eq(c.status,'OUTSIDE_WINDOW');eq(c.keepReturnPct,null);nOutside++;continue}
   eq(c.status,'OBSERVED');near(c.keepReturnPct,100*(g[e.end]/g[e.sale]-1));
  }
  const obs=accepted.filter(e=>e.end<g.length);eq(scenario.observed,obs.length);eq(scenario.overlap,nOverlap);eq(scenario.outsideWindow,nOutside);
  for(const row of scenario.rows){
   const k=ids.indexOf(row.isin);
   const nums=obs.map(e=>100*(.999*vals[k][e.end]/vals[k][e.entry]-g[e.end]/g[e.sale])).sort((a,b)=>a-b);
   // Exact comparison by integer products: 999/1000 cost factor.
   eq(row.higherThanKeep,obs.filter(e=>999n*BigInt(vals[k][e.end])*BigInt(g[e.sale])>1000n*BigInt(g[e.end])*BigInt(vals[k][e.entry])).length);
   eq(row.relativeToKeep.count,nums.length);
   if(!nums.length)eq([row.relativeToKeep.medianPp,row.relativeToKeep.worstPp,row.relativeToKeep.bestPp],[null,null,null]);
   else{const m=Math.floor(nums.length/2);near(row.relativeToKeep.medianPp,nums.length%2?nums[m]:(nums[m-1]+nums[m])/2);near(row.relativeToKeep.worstPp,nums[0]);near(row.relativeToKeep.bestPp,nums.at(-1)!);}
  }
 }
 eq(renderToStaticMarkup(<CoreOracleLaggedCrossingNav132 data={d}/>).includes('No es una estrategia validada'),true);
 return d;
}
const g=[100,95,90,100,95,101,93,91,...Array.from({length:40},()=>99),101,95,80,...Array.from({length:50},()=>90),105,99,...Array.from({length:50},()=>95)];
const a=g.map((_,i)=>80+i%31),b=g.map((_,i)=>120-i%33);const full=verify(g,a,b);
verify(g,g,g);for(const n of [2,3,7,9,20,31,48,70,100,130]){
 const short=verify(g.slice(0,n),a.slice(0,n),b.slice(0,n));
 if(short.status==='AVAILABLE'&&full.status==='AVAILABLE')for(const s of short.scenarios){const all=full.scenarios.find(x=>x.delay===s.delay)!;for(const c of s.cases){const known=all.cases.find(x=>x.signal===c.signal)!;eq(c.peak,known.peak);if(c.status==='OBSERVED')eq(c,known);if(c.status==='SKIPPED_OVERLAP')eq(c,known);}}
}
for(let j=0;j<90;j++){const v=Array.from({length:100},(_,i)=>100+(i*(j+3)%37)-i%11);verify(v,v.map((x,i)=>x+i%5),v.map((x,i)=>x-i%7));}
const missing=inspectFullCoreGlobalEpisodesNav130({...input([g,a,b]),series:input([g,a,b]).series.slice(1)},dates.at(-1)!).laggedCrossingNav132;eq(missing.status,'MISSING_GLOBAL_CSV');
console.log('NAV132',checks,'independent first crossings, fixed schedule/cost, overlap, prefix invariance and UI PASS');
